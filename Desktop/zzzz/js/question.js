import Quiz from './quiz.js';

export default class Question {
  constructor(quiz, container, onQuizEnd) {
    this.quiz = quiz;
    this.container = container;
    this.onQuizEnd = onQuizEnd;
    this.questionData = quiz.getCurrentQuestion();
    this.index = quiz.currentQuestionIndex;
    this.question = this.decodeHtml(this.questionData.question);
    this.correctAnswer = this.decodeHtml(this.questionData.correct_answer);
    this.category = this.decodeHtml(this.questionData.category);
    this.difficulty = this.questionData.difficulty || 'easy';
    this.wrongAnswers = [];
    if (this.questionData.incorrect_answers) {
      for (let i = 0; i < this.questionData.incorrect_answers.length; i++) {
        this.wrongAnswers.push(this.decodeHtml(this.questionData.incorrect_answers[i]));
      }
    }
    this.allAnswers = this.shuffleAnswers();
    this.answered = false;
    this.timerInterval = null;
    this.timeRemaining = 15;
  }

  decodeHtml(html) {
    if (!html) return '';
    let parser = new DOMParser();
    let doc = parser.parseFromString(html, 'text/html');
    return doc.documentElement.textContent;
  }

  shuffleAnswers() {
    let answers = [];
    for (let i = 0; i < this.wrongAnswers.length; i++) {
      answers.push(this.wrongAnswers[i]);
    }
    answers.push(this.correctAnswer);

    for (let i = answers.length - 1; i > 0; i--) {
      let j = Math.floor(Math.random() * (i + 1));
      let temp = answers[i];
      answers[i] = answers[j];
      answers[j] = temp;
    }
    return answers;
  }

  getProgress() {
    return Math.round(((this.index + 1) / this.quiz.numberOfQuestions) * 100);
  }

  playCorrectSound() {
    try {
      let ctx = new (window.AudioContext || window.webkitAudioContext)();
      let osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 600;
      osc.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } catch (e) {}
  }

  playWrongSound() {
    try {
      let ctx = new (window.AudioContext || window.webkitAudioContext)();
      let osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 200;
      osc.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } catch (e) {}
  }

  displayQuestion() {
    let answersHtml = '';
    for (let i = 0; i < this.allAnswers.length; i++) {
      let text = this.allAnswers[i];
      answersHtml += '<button class="answer-btn" data-answer="' + text + '">' +
        '<span class="answer-key">' + (i + 1) + '</span>' +
        '<span class="answer-text">' + text + '</span>' +
        '</button>';
    }

    let diffIcon = 'fa-face-smile';
    if (this.difficulty === 'medium') diffIcon = 'fa-face-meh';
    if (this.difficulty === 'hard') diffIcon = 'fa-skull';

    let html = '<div class="game-card question-card">' +
      '<div class="xp-bar-container">' +
        '<div class="xp-bar-header">' +
          '<span class="xp-label"><i class="fa-solid fa-bolt"></i> Progress</span>' +
          '<span class="xp-value">Question ' + (this.index + 1) + '/' + this.quiz.numberOfQuestions + '</span>' +
        '</div>' +
        '<div class="xp-bar">' +
          '<div class="xp-bar-fill" style="width: ' + this.getProgress() + '%"></div>' +
        '</div>' +
      '</div>' +
      '<div class="stats-row">' +
        '<div class="stat-badge category"><i class="fa-solid fa-bookmark"></i><span>' + this.category + '</span></div>' +
        '<div class="stat-badge difficulty ' + this.difficulty + '"><i class="fa-solid ' + diffIcon + '"></i><span>' + this.difficulty + '</span></div>' +
        '<div class="stat-badge timer"><i class="fa-solid fa-stopwatch"></i><span class="timer-value">' + this.timeRemaining + '</span>s</div>' +
        '<div class="stat-badge counter"><i class="fa-solid fa-gamepad"></i><span>' + (this.index + 1) + '/' + this.quiz.numberOfQuestions + '</span></div>' +
      '</div>' +
      '<h2 class="question-text">' + this.question + '</h2>' +
      '<div class="answers-grid">' + answersHtml + '</div>' +
      '<p class="keyboard-hint"><i class="fa-regular fa-keyboard"></i> Press 1-4 to select</p>' +
      '<div class="score-panel">' +
        '<div class="score-item">' +
          '<div class="score-item-label">Score</div>' +
          '<div class="score-item-value">' + this.quiz.score + '</div>' +
        '</div>' +
      '</div>' +
    '</div>';

    this.container.innerHTML = html;
    this.addEventListeners();
    this.startTimer();
  }

  addEventListeners() {
    let btns = this.container.querySelectorAll('.answer-btn');
    for (let i = 0; i < btns.length; i++) {
      let btn = btns[i];
      btn.addEventListener('click', () => {
        this.checkAnswer(btn);
      });
    }

    this.handleKeydown = (e) => {
      if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
        let idx = parseInt(e.key) - 1;
        let buttons = this.container.querySelectorAll('.answer-btn');
        if (buttons[idx]) {
          this.checkAnswer(buttons[idx]);
        }
      }
    };
    document.addEventListener('keydown', this.handleKeydown);
  }

  removeEventListeners() {
    if (this.handleKeydown) {
      document.removeEventListener('keydown', this.handleKeydown);
      this.handleKeydown = null;
    }
  }

  startTimer() {
    let timerEl = this.container.querySelector('.timer-value');
    let timerBadge = this.container.querySelector('.stat-badge.timer');
    this.timerInterval = setInterval(() => {
      this.timeRemaining = this.timeRemaining - 1;
      if (timerEl) {
        timerEl.textContent = this.timeRemaining;
      }
      if (this.timeRemaining <= 10 && timerBadge) {
        timerBadge.classList.add('warning');
      }
      if (this.timeRemaining <= 0) {
        this.stopTimer();
        this.handleTimeUp();
      }
    }, 1000);
  }

  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  handleTimeUp() {
    this.answered = true;
    this.removeEventListeners();
    this.highlightCorrectAnswer();

    let grid = this.container.querySelector('.answers-grid');
    if (grid) {
      let msg = document.createElement('div');
      msg.className = 'time-up-message';
      msg.innerHTML = '<i class="fa-solid fa-clock"></i> TIME\'S UP!';
      grid.insertAdjacentElement('beforebegin', msg);
    }

    let btns = this.container.querySelectorAll('.answer-btn');
    for (let i = 0; i < btns.length; i++) {
      if (!btns[i].classList.contains('correct-reveal')) {
        btns[i].classList.add('disabled');
      }
    }

    this.playWrongSound();
    this.animateQuestion();
  }

  checkAnswer(choiceElement) {
    if (this.answered) return;
    this.answered = true;
    this.stopTimer();
    this.removeEventListeners();

    let selected = choiceElement.getAttribute('data-answer');
    if (selected && selected.toLowerCase() === this.correctAnswer.toLowerCase()) {
      choiceElement.classList.add('correct');
      this.quiz.incrementScore();
      let scoreVal = this.container.querySelector('.score-item-value');
      if (scoreVal) {
        scoreVal.textContent = this.quiz.score;
      }
      this.playCorrectSound();
    } else {
      choiceElement.classList.add('wrong');
      this.highlightCorrectAnswer();
      this.playWrongSound();
    }

    let btns = this.container.querySelectorAll('.answer-btn');
    for (let i = 0; i < btns.length; i++) {
      if (btns[i] !== choiceElement && !btns[i].classList.contains('correct-reveal')) {
        btns[i].classList.add('disabled');
      }
    }

    this.animateQuestion();
  }

  highlightCorrectAnswer() {
    let btns = this.container.querySelectorAll('.answer-btn');
    for (let i = 0; i < btns.length; i++) {
      let ans = btns[i].getAttribute('data-answer');
      if (ans && ans.toLowerCase() === this.correctAnswer.toLowerCase()) {
        btns[i].classList.add('correct-reveal');
      }
    }
  }

  getNextQuestion() {
    if (this.quiz.nextQuestion()) {
      let nextQ = new Question(this.quiz, this.container, this.onQuizEnd);
      nextQ.displayQuestion();
    } else {
      this.container.innerHTML = this.quiz.endQuiz();
      let restartBtn = this.container.querySelector('.btn-restart');
      if (restartBtn) {
        restartBtn.addEventListener('click', () => {
          this.onQuizEnd();
        });
      }
    }
  }

  animateQuestion() {
    setTimeout(() => {
      let card = this.container.querySelector('.question-card');
      if (card) {
        card.classList.add('exit');
      }
      setTimeout(() => {
        this.getNextQuestion();
      }, 400);
    }, 1500);
  }
}
