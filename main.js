document.addEventListener('DOMContentLoaded', () => {
    const menuScreen = document.getElementById('menu-screen');
    const learnScreen = document.getElementById('learn-screen');
    const quizScreen = document.getElementById('quiz-screen');
    
    const numberButtonsContainer = document.getElementById('number-buttons');
    const randomQuizBtn = document.getElementById('random-quiz-btn');
    
    const learnTitle = document.getElementById('learn-title');
    const learnList = document.getElementById('learn-list');
    const learnToQuizBtn = document.getElementById('learn-to-quiz-btn');
    
    const scoreEl = document.getElementById('score');
    const comboEl = document.getElementById('combo');
    const questionText = document.getElementById('question-text');
    const optionsGrid = document.getElementById('options-grid');
    
    const backButtons = document.querySelectorAll('.action-back');
    const bloodFlash = document.getElementById('blood-flash');
    
    let currentNumber = null;
    let score = 0;
    let combo = 0;
    let quizMode = 'single';
    let currentAnswer = 0;
    
    initMenu();
    createCreepyBackground();

    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    
    function playBeep(type) {
        if(audioCtx.state === 'suspended') audioCtx.resume();
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        if (type === 'correct') {
            // Eerie ascending tone
            osc.frequency.setValueAtTime(200, audioCtx.currentTime); 
            osc.frequency.exponentialRampToValueAtTime(300, audioCtx.currentTime + 0.3);
            gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
            osc.type = 'sine';
            osc.start();
            osc.stop(audioCtx.currentTime + 0.5);
        } else if (type === 'wrong') {
            // Low terrifying drone/jump scare 
            osc.frequency.setValueAtTime(80, audioCtx.currentTime);
            osc.frequency.linearRampToValueAtTime(40, audioCtx.currentTime + 0.4); 
            gainNode.gain.setValueAtTime(1, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.6);
            
            // Add a screeching dissonant overtone
            const osc2 = audioCtx.createOscillator();
            osc2.type = 'sawtooth';
            osc2.frequency.setValueAtTime(150, audioCtx.currentTime);
            osc2.frequency.linearRampToValueAtTime(50, audioCtx.currentTime + 0.5);
            const gain2 = audioCtx.createGain();
            gain2.gain.setValueAtTime(0.3, audioCtx.currentTime);
            gain2.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
            osc2.connect(gain2);
            gain2.connect(audioCtx.destination);
            osc2.start();
            osc2.stop(audioCtx.currentTime + 0.5);
            
            osc.type = 'square';
            osc.start();
            osc.stop(audioCtx.currentTime + 0.6);
        } else if (type === 'click') {
            // Dull wooden knock or heavy click
            osc.frequency.setValueAtTime(120, audioCtx.currentTime);
            gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
            osc.type = 'square';
            osc.start();
            osc.stop(audioCtx.currentTime + 0.1);
        }
    }

    function showScreen(screenEl) {
        [menuScreen, learnScreen, quizScreen].forEach(s => s.classList.remove('active'));
        screenEl.classList.add('active');
        playBeep('click');
    }

    function initMenu() {
        for(let i = 2; i <= 9; i++) {
            const btn = document.createElement('button');
            btn.className = 'btn btn-number';
            btn.innerHTML = `${i}단`;
            btn.onclick = () => startLearnMode(i);
            numberButtonsContainer.appendChild(btn);
        }
    }

    function startLearnMode(num) {
        currentNumber = num;
        learnTitle.innerHTML = `🦇 ${num}단의 저주 🦇`;
        learnList.innerHTML = '';
        
        for(let i = 1; i <= 9; i++) {
            const item = document.createElement('div');
            item.className = 'learn-item';
            item.style.animationDelay = `${i * 0.1}s`;
            item.innerHTML = `
                <span>${num}</span>
                <span>x</span>
                <span>${i}</span>
                <span>=</span>
                <span class="ans">${num * i}</span>
            `;
            learnList.appendChild(item);
        }
        
        showScreen(learnScreen);
    }

    function startQuizMode(mode) {
        quizMode = mode;
        score = 0;
        combo = 0;
        updateScoreBoard();
        nextQuestion();
        showScreen(quizScreen);
    }
    
    function nextQuestion() {
        let t1 = quizMode === 'single' ? currentNumber : Math.floor(Math.random() * 8) + 2; 
        let t2 = Math.floor(Math.random() * 9) + 1; 
        currentAnswer = t1 * t2;
        
        const qContainer = document.querySelector('.question-container');
        qContainer.classList.remove('shake');
        void qContainer.offsetWidth; // trigger reflow
        
        questionText.innerHTML = `${t1} x ${t2} = <span style="color:var(--primary)">?</span>`;
        
        generateOptions(currentAnswer, t1, t2);
    }

    function generateOptions(correct, t1, t2) {
        optionsGrid.innerHTML = '';
        
        let opts = [correct];
        while(opts.length < 4) {
            let offset = Math.floor(Math.random() * 10) - 5; 
            if(offset === 0) offset = 5;
            let wrong = correct + offset;
            
            if(Math.random() > 0.6) {
                wrong = Math.floor(Math.random() * 8 + 2) * Math.floor(Math.random() * 9 + 1);
            }
            
            if(!opts.includes(wrong) && wrong > 0) {
                opts.push(wrong);
            }
        }
        
        opts.sort(() => Math.random() - 0.5);
        
        opts.forEach((val) => {
            const btn = document.createElement('button');
            btn.className = `btn btn-large option-btn`;
            btn.innerHTML = val;
            btn.onclick = () => checkAnswer(val);
            optionsGrid.appendChild(btn);
        });
    }

    function checkAnswer(selected) {
        const qContainer = document.querySelector('.question-container');
        if(selected === currentAnswer) {
            playBeep('correct');
            score += 10 + (combo * 5);
            combo += 1;
            updateScoreBoard();
            fireDarkConfetti();
            
            qContainer.style.transform = 'scale(1.05)';
            qContainer.style.borderColor = '#00ff00';
            setTimeout(() => {
                qContainer.style.transform = 'scale(1)';
                qContainer.style.borderColor = '#440000';
                nextQuestion();
            }, 300);
            
        } else {
            playBeep('wrong');
            combo = 0;
            updateScoreBoard();
            
            qContainer.classList.add('shake');
            bloodFlash.classList.add('flash-anim');
            
            setTimeout(() => {
                qContainer.classList.remove('shake');
                bloodFlash.classList.remove('flash-anim');
            }, 600);
        }
    }

    function updateScoreBoard() {
        animateValue(scoreEl, parseInt(scoreEl.innerText), score, 300);
        comboEl.innerText = combo;
        const comboBoard = document.getElementById('combo-board');
        if(combo > 0) {
            comboBoard.style.transform = 'scale(1.2)';
            comboBoard.style.color = '#ff0000';
            setTimeout(() => {
                comboBoard.style.transform = 'scale(1)';
            }, 200);
        } else {
            comboBoard.style.color = 'var(--text-main)';
        }
    }

    function animateValue(obj, start, end, duration) {
        let startTimestamp = null;
        const step = (timestamp) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            obj.innerHTML = Math.floor(progress * (end - start) + start);
            if (progress < 1) {
                window.requestAnimationFrame(step);
            }
        };
        window.requestAnimationFrame(step);
    }

    function fireDarkConfetti() {
        if(window.confetti) {
            confetti({
                particleCount: 50,
                spread: 100,
                origin: { y: 0.8 },
                colors: ['#8b0000', '#000000', '#4a0000'] // Blood red and pitch black
            });
        }
    }

    function createCreepyBackground() {
        const container = document.querySelector('.background-elements');
        const shapes = ['🕷️', '🦇', '💀', '🕸️', '🩸', '👻'];
        
        for(let i=0; i<20; i++) {
            let el = document.createElement('div');
            el.className = 'bg-shape';
            el.innerHTML = shapes[Math.floor(Math.random() * shapes.length)];
            el.style.fontSize = `${Math.random() * 3 + 2}rem`;
            el.style.left = `${Math.random() * 100}vw`;
            el.style.animationDelay = `${Math.random() * -15}s`;
            el.style.animationDuration = `${Math.random() * 10 + 15}s`;
            container.appendChild(el);
        }
    }

    randomQuizBtn.addEventListener('click', () => startQuizMode('random'));
    learnToQuizBtn.addEventListener('click', () => startQuizMode('single'));
    
    backButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            showScreen(menuScreen);
        });
    });
});
