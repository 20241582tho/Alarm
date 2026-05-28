// DOM 요소 캐싱
const analogClock = document.getElementById('analogClock');
const hourHand = document.getElementById('hourHand');
const minuteHand = document.getElementById('minuteHand');
const secondHand = document.getElementById('secondHand');
const digitalClockTime = document.getElementById('digitalClockTime');
const digitalClockSeconds = document.getElementById('digitalClockSeconds');
const digitalClockDate = document.getElementById('digitalClockDate');

// 탭 버튼 및 패널
const tabButtons = document.querySelectorAll('.tab-btn');
const tabPanes = document.querySelectorAll('.tab-pane');

// 알람 관련 DOM
const alarmHour = document.getElementById('alarmHour');
const alarmMinute = document.getElementById('alarmMinute');
const meridiemAM = document.getElementById('meridiemAM');
const meridiemPM = document.getElementById('meridiemPM');
const alarmLabel = document.getElementById('alarmLabel');
const weekdayButtons = document.querySelectorAll('.weekday-btn');
const addAlarmBtn = document.getElementById('addAlarmBtn');
const alarmList = document.getElementById('alarmList');

// 알람 울림 오버레이 DOM
const alarmOverlay = document.getElementById('alarmOverlay');
const overlayTime = document.getElementById('overlayTime');
const overlayLabel = document.getElementById('overlayLabel');
const overlaySnoozeBtn = document.getElementById('overlaySnoozeBtn');
const overlayDismissBtn = document.getElementById('overlayDismissBtn');

// 타이머 관련 DOM
const timerDisplay = document.getElementById('timerDisplay');
const timerProgress = document.getElementById('timerProgress');
const timerHoursInput = document.getElementById('timerHours');
const timerMinutesInput = document.getElementById('timerMinutes');
const timerSecondsInput = document.getElementById('timerSeconds');
const timerStartBtn = document.getElementById('timerStartBtn');
const timerPauseBtn = document.getElementById('timerPauseBtn');
const timerResetBtn = document.getElementById('timerResetBtn');
const presetButtons = document.querySelectorAll('.preset-btn');
const timerSpinners = document.getElementById('timerSpinners');

// 스톱워치 관련 DOM
const swDisplayTime = document.getElementById('swDisplayTime');
const swDisplayMs = document.getElementById('swDisplayMs');
const swStartBtn = document.getElementById('swStartBtn');
const swPauseBtn = document.getElementById('swPauseBtn');
const swResetBtn = document.getElementById('swResetBtn');
const swLapBtn = document.getElementById('swLapBtn');
const swLapList = document.getElementById('swLapList');

// -------------------------------------------------------------
// 전역 상태 변수
// -------------------------------------------------------------
let alarms = [];
let activeRingingAlarm = null;
let activeMeridiem = 'AM';
let selectedWeekdays = [];

// 오디오 합성용 (Web Audio API)
let audioContext = null;
let synthIntervalId = null;

// 타이머 상태
let timerDuration = 0; // 초 단위
let timerRemaining = 0;
let timerIntervalId = null;
let timerTotalSeconds = 0; // 시작 시점의 총 시간 (원형 게이지용)

// 스톱워치 상태
let swIntervalId = null;
let swStartTime = 0;
let swElapsedTime = 0;
let swLaps = [];

// -------------------------------------------------------------
// 초기화 작업
// -------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
    initAnalogClockMarks();
    initTabNavigation();
    initAlarmForm();
    initNotifications();
    loadAlarms();
    
    // 실시간 시계 스타트
    setInterval(updateClock, 1000);
    updateClock(); // 즉시 한 번 실행
});

// -------------------------------------------------------------
// 1. 아날로그 & 디지털 시계 엔진
// -------------------------------------------------------------
function initAnalogClockMarks() {
    // 아날로그 시계 12개 눈금 동적 생성
    for (let i = 0; i < 12; i++) {
        const mark = document.createElement('div');
        mark.classList.add('clock-mark');
        if (i % 3 === 0) mark.classList.add('major');
        mark.style.transform = `rotate(${i * 30}deg)`;
        analogClock.appendChild(mark);
    }
}

function updateClock() {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    const milliseconds = now.getMilliseconds();

    // 아날로그 시계 바늘 제어 (부드러운 움직임 가미)
    const secondDeg = ((seconds + milliseconds / 1000) * 6) % 360;
    const minuteDeg = ((minutes + seconds / 60) * 6) % 360;
    const hourDeg = (((hours % 12) + minutes / 60 + seconds / 3600) * 30) % 360;

    secondHand.style.transform = `rotate(${secondDeg}deg)`;
    minuteHand.style.transform = `rotate(${minuteDeg}deg)`;
    hourHand.style.transform = `rotate(${hourDeg}deg)`;

    // 디지털 시계 업데이트
    const displayHours = hours % 12 === 0 ? 12 : hours % 12;
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const formattedHours = String(displayHours).padStart(2, '0');
    const formattedMinutes = String(minutes).padStart(2, '0');
    const formattedSeconds = String(seconds).padStart(2, '0');

    digitalClockTime.innerHTML = `${formattedHours}:${formattedMinutes}`;
    digitalClockSeconds.innerText = formattedSeconds;

    // 날짜 업데이트 (예: 2026년 05월 28일 목요일)
    const weekDaysKo = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
    const formattedDate = `${now.getFullYear()}년 ${String(now.getMonth() + 1).padStart(2, '0')}월 ${String(now.getDate()).padStart(2, '0')}일 ${weekDaysKo[now.getDay()]}`;
    digitalClockDate.innerText = formattedDate;

    // 알람 작동 체크
    checkAlarms(now, hours, minutes, seconds);
}

// -------------------------------------------------------------
// 2. 탭 네비게이션 제어
// -------------------------------------------------------------
function initTabNavigation() {
    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.getAttribute('data-tab');
            
            tabButtons.forEach(b => b.classList.remove('active'));
            tabPanes.forEach(pane => pane.classList.remove('active'));
            
            btn.classList.add('active');
            document.getElementById(`pane-${targetTab}`).classList.add('active');
        });
    });
}

// -------------------------------------------------------------
// 3. 알람 매니저 (CRUD + LocalStorage)
// -------------------------------------------------------------
function initAlarmForm() {
    // 오전 / 오후 토글 버튼 이벤트
    meridiemAM.addEventListener('click', () => {
        activeMeridiem = 'AM';
        meridiemAM.classList.add('active');
        meridiemPM.classList.remove('active');
    });
    
    meridiemPM.addEventListener('click', () => {
        activeMeridiem = 'PM';
        meridiemPM.classList.add('active');
        meridiemAM.classList.remove('active');
    });

    // 요일 다중 선택 토글
    weekdayButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const day = parseInt(btn.getAttribute('data-day'));
            if (selectedWeekdays.includes(day)) {
                selectedWeekdays = selectedWeekdays.filter(d => d !== day);
                btn.classList.remove('active');
            } else {
                selectedWeekdays.push(day);
                btn.classList.add('active');
            }
        });
    });

    // 시간 입력란 보정 기능 (자릿수 보정 및 최대치 제약)
    alarmHour.addEventListener('blur', () => {
        let val = parseInt(alarmHour.value) || 7;
        if (val < 1) val = 1;
        if (val > 12) val = 12;
        alarmHour.value = String(val).padStart(2, '0');
    });

    alarmMinute.addEventListener('blur', () => {
        let val = parseInt(alarmMinute.value) || 0;
        if (val < 0) val = 0;
        if (val > 59) val = 59;
        alarmMinute.value = String(val).padStart(2, '0');
    });

    // 알람 등록 버튼 클릭
    addAlarmBtn.addEventListener('click', addNewAlarm);
}

function loadAlarms() {
    const saved = localStorage.getItem('aura_alarms');
    if (saved) {
        try {
            alarms = JSON.parse(saved);
        } catch (e) {
            alarms = [];
        }
    }
    renderAlarms();
}

function saveAlarms() {
    localStorage.setItem('aura_alarms', JSON.stringify(alarms));
}

function addNewAlarm() {
    const h = parseInt(alarmHour.value);
    const m = parseInt(alarmMinute.value);
    const label = alarmLabel.value.trim() || '알람';
    
    if (isNaN(h) || isNaN(m)) return;

    const newAlarm = {
        id: Date.now().toString(),
        hour: h,
        minute: m,
        meridiem: activeMeridiem,
        label: label,
        weekdays: [...selectedWeekdays].sort(), // 요일 정렬 보관
        enabled: true,
        isSnoozed: false,
        snoozeTime: null
    };

    alarms.push(newAlarm);
    saveAlarms();
    renderAlarms();

    // 입력 폼 리셋
    alarmLabel.value = '';
    selectedWeekdays = [];
    weekdayButtons.forEach(btn => btn.classList.remove('active'));
}

function deleteAlarm(id) {
    alarms = alarms.filter(a => a.id !== id);
    saveAlarms();
    renderAlarms();
    
    // 만약 울리고 있던 알람이 삭제되면 오버레이 닫기
    if (activeRingingAlarm && activeRingingAlarm.id === id) {
        dismissRingingAlarm();
    }
}

function toggleAlarm(id, isEnabled) {
    const alarm = alarms.find(a => a.id === id);
    if (alarm) {
        alarm.enabled = isEnabled;
        alarm.isSnoozed = false; // 토글 시 스누즈 리셋
        alarm.snoozeTime = null;
        saveAlarms();
        renderAlarms();
    }
}

function renderAlarms() {
    if (alarms.length === 0) {
        alarmList.innerHTML = '<div class="no-alarms-msg">등록된 알람이 없습니다.</div>';
        return;
    }

    alarmList.innerHTML = '';
    const dayNames = ['일', '월', '화', '수', '목', '금', '토'];

    // 시간 순 정렬 (오전/오후 -> 시간 -> 분)
    const sortedAlarms = [...alarms].sort((a, b) => {
        const aHour24 = (a.hour % 12) + (a.meridiem === 'PM' ? 12 : 0);
        const bHour24 = (b.hour % 12) + (b.meridiem === 'PM' ? 12 : 0);
        if (aHour24 !== bHour24) return aHour24 - bHour24;
        return a.minute - b.minute;
    });

    sortedAlarms.forEach(alarm => {
        const item = document.createElement('div');
        item.classList.add('alarm-item');
        if (!alarm.enabled) item.classList.add('disabled');

        // 요일 텍스트 포맷팅
        let daysText = '매일';
        if (alarm.weekdays.length === 0) {
            daysText = '한 번만 실행';
        } else if (alarm.weekdays.length === 5 && !alarm.weekdays.includes(0) && !alarm.weekdays.includes(6)) {
            daysText = '평일 (월~금)';
        } else if (alarm.weekdays.length === 2 && alarm.weekdays.includes(0) && alarm.weekdays.includes(6)) {
            daysText = '주말 (토, 일)';
        } else if (alarm.weekdays.length < 7) {
            daysText = alarm.weekdays.map(d => dayNames[d]).join(', ') + '요일';
        }

        item.innerHTML = `
            <div class="alarm-item-time">
                <div class="alarm-item-time-text">
                    ${String(alarm.hour).padStart(2, '0')}:${String(alarm.minute).padStart(2, '0')}
                    <span>${alarm.meridiem}</span>
                </div>
                <div class="alarm-item-details">
                    <span class="alarm-item-label">${escapeHtml(alarm.label)}</span>
                    <span class="alarm-item-days">${daysText}</span>
                </div>
            </div>
            <div class="alarm-item-actions">
                <label class="switch">
                    <input type="checkbox" ${alarm.enabled ? 'checked' : ''} onchange="toggleAlarm('${alarm.id}', this.checked)">
                    <span class="slider"></span>
                </label>
                <button class="delete-btn" onclick="deleteAlarm('${alarm.id}')" title="알람 삭제">
                    <svg viewBox="0 0 24 24">
                        <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
                    </svg>
                </button>
            </div>
        `;
        alarmList.appendChild(item);
    });
}

function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

// 글로벌 윈도우 스코프 함수 연결 (HTML 인라인 이벤트 핸들러용)
window.toggleAlarm = toggleAlarm;
window.deleteAlarm = deleteAlarm;

// -------------------------------------------------------------
// 4. 알람 검증 및 실시간 울림 제어
// -------------------------------------------------------------
function checkAlarms(now, hours24, minutes, seconds) {
    // 0초에만 정확하게 1번 트리거하여 확인
    if (seconds !== 0) return;

    const currentDay = now.getDay();
    const currentMeridiem = hours24 >= 12 ? 'PM' : 'AM';
    const currentHour12 = hours24 % 12 === 0 ? 12 : hours24 % 12;

    alarms.forEach(alarm => {
        if (!alarm.enabled) return;

        // 스누즈(다시 알림) 상태에 대한 체크
        if (alarm.isSnoozed && alarm.snoozeTime) {
            const sTime = new Date(alarm.snoozeTime);
            if (now.getHours() === sTime.getHours() && now.getMinutes() === sTime.getMinutes()) {
                triggerAlarm(alarm);
            }
            return;
        }

        // 특정 요일 지정 시 대조
        if (alarm.weekdays.length > 0 && !alarm.weekdays.includes(currentDay)) {
            return;
        }

        // 일반 시간 대조
        if (alarm.hour === currentHour12 && alarm.minute === minutes && alarm.meridiem === currentMeridiem) {
            triggerAlarm(alarm);
        }
    });
}

function triggerAlarm(alarm) {
    if (activeRingingAlarm) return; // 이미 알람이 울리는 중이면 중복 방지

    activeRingingAlarm = alarm;
    
    // 오버레이 UI 셋업 및 활성화
    overlayTime.innerText = `${String(alarm.hour).padStart(2, '0')}:${String(alarm.minute).padStart(2, '0')} ${alarm.meridiem}`;
    overlayLabel.innerText = alarm.label;
    alarmOverlay.classList.add('active');

    // 오디오 경고음 합성 실행
    startAlarmSound();

    // 데스크톱 알림 연동
    sendDesktopNotification(alarm.label, `설정한 알람 시간(${alarm.hour}:${alarm.minute} ${alarm.meridiem})이 되었습니다.`);
}

function dismissRingingAlarm() {
    stopAlarmSound();
    alarmOverlay.classList.remove('active');
    
    if (activeRingingAlarm) {
        // 반복이 없는 1회성 알람일 경우 비활성화 처리
        if (activeRingingAlarm.weekdays.length === 0) {
            const index = alarms.findIndex(a => a.id === activeRingingAlarm.id);
            if (index !== -1) {
                alarms[index].enabled = false;
                alarms[index].isSnoozed = false;
                alarms[index].snoozeTime = null;
                saveAlarms();
                renderAlarms();
            }
        } else {
            // 반복 알람이면 스누즈 상태만 초기화
            const index = alarms.findIndex(a => a.id === activeRingingAlarm.id);
            if (index !== -1) {
                alarms[index].isSnoozed = false;
                alarms[index].snoozeTime = null;
                saveAlarms();
            }
        }
    }
    
    activeRingingAlarm = null;
}

function snoozeRingingAlarm() {
    stopAlarmSound();
    alarmOverlay.classList.remove('active');

    if (activeRingingAlarm) {
        const snoozeDate = new Date();
        snoozeDate.setMinutes(snoozeDate.getMinutes() + 5); // 5분 스누즈

        const index = alarms.findIndex(a => a.id === activeRingingAlarm.id);
        if (index !== -1) {
            alarms[index].isSnoozed = true;
            alarms[index].snoozeTime = snoozeDate.getTime();
            saveAlarms();
            renderAlarms();
        }
    }

    activeRingingAlarm = null;
}

// 오버레이 버튼 이벤트 바인딩
overlayDismissBtn.addEventListener('click', dismissRingingAlarm);
overlaySnoozeBtn.addEventListener('click', snoozeRingingAlarm);

// -------------------------------------------------------------
// 5. 오디오 합성 엔진 (Web Audio API)
// -------------------------------------------------------------
function startAlarmSound() {
    // 이전 오디오 타이머 클리어
    if (synthIntervalId) clearInterval(synthIntervalId);
    
    try {
        if (!audioContext) {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioContext.state === 'suspended') {
            audioContext.resume();
        }
    } catch (e) {
        console.error("Web Audio API를 지원하지 않는 브라우저이거나 사용자 인터랙션이 필요합니다.", e);
        return;
    }

    // 멜로디 톤 합성 재생 패턴 (1.2초 주기)
    const playBeepPattern = () => {
        if (!audioContext || audioContext.state === 'suspended') return;
        
        const now = audioContext.currentTime;
        
        // 맑고 경쾌하지만 눈이 번쩍 뜨이는 연속 비프음 조합 (E6 -> A6 -> E6 -> A6)
        playTone(659.25, now, 0.15); // E5
        playTone(880.00, now + 0.15, 0.15); // A5
        playTone(659.25, now + 0.3, 0.15); // E5
        playTone(880.00, now + 0.45, 0.3); // A5 (약간 길게)
    };

    playBeepPattern();
    synthIntervalId = setInterval(playBeepPattern, 1200);
}

function playTone(freq, startTime, duration) {
    if (!audioContext) return;
    
    // 오실레이터(발진기) 및 볼륨 게인노드 노드 생성
    const osc = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    osc.connect(gainNode);
    gainNode.connect(audioContext.destination);

    // 맑은 사운드인 사인파(Sine wave) 설정
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    // 볼륨 오토메이션 페이드 아웃 (틱 소리 방지 및 부드러운 시작)
    gainNode.gain.setValueAtTime(0, startTime);
    gainNode.gain.linearRampToValueAtTime(0.3, startTime + 0.03); // 볼륨 증가
    gainNode.gain.setValueAtTime(0.3, startTime + duration - 0.03);
    gainNode.gain.linearRampToValueAtTime(0, startTime + duration); // 페이드 아웃

    osc.start(startTime);
    osc.stop(startTime + duration);
}

function stopAlarmSound() {
    if (synthIntervalId) {
        clearInterval(synthIntervalId);
        synthIntervalId = null;
    }
}

// -------------------------------------------------------------
// 6. 데스크톱 브라우저 알림 (HTML5 Notification API)
// -------------------------------------------------------------
function initNotifications() {
    if ("Notification" in window) {
        if (Notification.permission !== "granted" && Notification.permission !== "denied") {
            Notification.requestPermission();
        }
    }
}

function sendDesktopNotification(title, message) {
    if ("Notification" in window && Notification.permission === "granted") {
        new Notification(title, {
            body: message,
            icon: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&q=80&w=120' // 가볍고 세련된 시계 그래픽 링크
        });
    }
}

// -------------------------------------------------------------
// 7. 고정밀 타이머 (Timer) 엔진
// -------------------------------------------------------------
// 프리셋 버튼들 세팅
presetButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        const sec = parseInt(btn.getAttribute('data-sec'));
        
        // 입력 칸 채우기
        const h = Math.floor(sec / 3600);
        const m = Math.floor((sec % 3600) / 60);
        const s = sec % 60;
        
        timerHoursInput.value = h;
        timerMinutesInput.value = m;
        timerSecondsInput.value = s;
        
        timerTotalSeconds = sec;
        timerRemaining = sec;
        
        updateTimerDisplay();
        updateTimerProgress(1); // 게이지 꽉 채우기
    });
});

timerStartBtn.addEventListener('click', () => {
    if (timerIntervalId) return;

    // 입력값 파싱
    const h = parseInt(timerHoursInput.value) || 0;
    const m = parseInt(timerMinutesInput.value) || 0;
    const s = parseInt(timerSecondsInput.value) || 0;
    
    const totalSec = (h * 3600) + (m * 60) + s;
    
    if (totalSec <= 0) return;

    // 남은 시간 값 설정 (일시정지 후 재생인 경우 기존 Remaining 보존)
    if (timerRemaining <= 0 || timerTotalSeconds !== totalSec) {
        timerTotalSeconds = totalSec;
        timerRemaining = totalSec;
    }

    // UI 모드 갱신
    timerSpinners.classList.add('hidden');
    timerStartBtn.classList.add('hidden');
    timerPauseBtn.classList.remove('hidden');

    updateTimerDisplay();

    timerIntervalId = setInterval(() => {
        timerRemaining--;
        updateTimerDisplay();
        
        // 원형 진행 바 갱신 (628 = 2 * PI * 100)
        const percentage = timerRemaining / timerTotalSeconds;
        updateTimerProgress(percentage);

        if (timerRemaining <= 0) {
            clearInterval(timerIntervalId);
            timerIntervalId = null;
            
            // 타이머 종료 알림 오디오 합성음 트리거
            triggerTimerEnd();
        }
    }, 1000);
});

timerPauseBtn.addEventListener('click', () => {
    if (!timerIntervalId) return;
    
    clearInterval(timerIntervalId);
    timerIntervalId = null;
    
    timerPauseBtn.classList.add('hidden');
    timerStartBtn.classList.remove('hidden');
});

timerResetBtn.addEventListener('click', () => {
    if (timerIntervalId) {
        clearInterval(timerIntervalId);
        timerIntervalId = null;
    }

    timerRemaining = 0;
    timerTotalSeconds = 0;
    
    timerSpinners.classList.remove('hidden');
    timerPauseBtn.classList.add('hidden');
    timerStartBtn.classList.remove('hidden');

    timerHoursInput.value = '0';
    timerMinutesInput.value = '05';
    timerSecondsInput.value = '00';

    updateTimerDisplay();
    updateTimerProgress(0); // 게이지 리셋
});

function updateTimerDisplay() {
    const hours = Math.floor(timerRemaining / 3600);
    const minutes = Math.floor((timerRemaining % 3600) / 60);
    const seconds = timerRemaining % 60;
    
    timerDisplay.innerText = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function updateTimerProgress(percentage) {
    const strokeDashArray = 628; // 2 * Math.PI * 100
    const offset = strokeDashArray * (1 - percentage);
    timerProgress.style.strokeDashoffset = percentage <= 0 ? strokeDashArray : offset;
}

function triggerTimerEnd() {
    // 타이머 종료음
    startAlarmSound();
    
    // UI 전환 및 알림창
    sendDesktopNotification("AURA 타이머 완료", "설정하신 타이머 시간이 모두 완료되었습니다!");
    
    setTimeout(() => {
        stopAlarmSound();
        alert("타이머가 완료되었습니다!");
        timerResetBtn.click();
    }, 100);
}

// -------------------------------------------------------------
// 8. 고정밀 스톱워치 (Stopwatch) 엔진
// -------------------------------------------------------------
swStartBtn.addEventListener('click', () => {
    if (swIntervalId) return;
    
    swStartTime = Date.now() - swElapsedTime;
    swIntervalId = setInterval(updateStopwatch, 10); // 10ms 단위

    swStartBtn.classList.add('hidden');
    swPauseBtn.classList.remove('hidden');
    swResetBtn.disabled = true;
    swLapBtn.disabled = false;
});

swPauseBtn.addEventListener('click', () => {
    if (!swIntervalId) return;

    clearInterval(swIntervalId);
    swIntervalId = null;

    swPauseBtn.classList.add('hidden');
    swStartBtn.classList.remove('hidden');
    swResetBtn.disabled = false;
    swLapBtn.disabled = true;
});

swResetBtn.addEventListener('click', () => {
    clearInterval(swIntervalId);
    swIntervalId = null;
    
    swStartTime = 0;
    swElapsedTime = 0;
    swLaps = [];

    swDisplayTime.innerText = "00:00:00";
    swDisplayMs.innerText = ".00";

    swStartBtn.classList.remove('hidden');
    swPauseBtn.classList.add('hidden');
    
    swResetBtn.disabled = true;
    swLapBtn.disabled = true;
    swLapList.innerHTML = '';
});

swLapBtn.addEventListener('click', () => {
    if (!swIntervalId) return;

    const lapTime = swElapsedTime;
    swLaps.push(lapTime);

    const lapItem = document.createElement('div');
    lapItem.classList.add('lap-item');
    
    const formattedLap = formatSwTime(lapTime);
    
    lapItem.innerHTML = `
        <span class="lap-item-no">LAP ${swLaps.length}</span>
        <span class="lap-item-time">${formattedLap.time}${formattedLap.ms}</span>
    `;
    
    // 최근 랩 기록이 상단에 배치되도록 함
    swLapList.insertBefore(lapItem, swLapList.firstChild);
});

function updateStopwatch() {
    swElapsedTime = Date.now() - swStartTime;
    
    const formatted = formatSwTime(swElapsedTime);
    swDisplayTime.innerText = formatted.time;
    swDisplayMs.innerText = formatted.ms;
}

function formatSwTime(elapsed) {
    const hours = Math.floor(elapsed / 3600000);
    const minutes = Math.floor((elapsed % 3600000) / 60000);
    const seconds = Math.floor((elapsed % 60000) / 1000);
    const ms = Math.floor((elapsed % 1000) / 10); // 2자리 밀리초

    const formattedTime = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    const formattedMs = `.${String(ms).padStart(2, '0')}`;

    return { time: formattedTime, ms: formattedMs };
}
