import Quiz from './quiz.js';
import Question from './question.js';

let quizOptionsForm = document.getElementById('quizOptions');
let playerNameInput = document.getElementById('playerName');
let categoryInput = document.getElementById('categoryMenu');
let difficultyOptions = document.getElementById('difficultyOptions');
let questionsNumber = document.getElementById('questionsNumber');
let startQuizBtn = document.getElementById('startQuiz');
let questionsContainer = document.getElementById('questionsContainer');

let currentQuiz = null;

function showLoading() {
  questionsContainer.innerHTML = '<div class="loading-overlay"><div class="loading-spinner"></div><p class="loading-text">Loading Questions...</p></div>';
}

function hideLoading() {
  let overlay = questionsContainer.querySelector('.loading-overlay');
  if (overlay) {
    overlay.remove();
  }
}

function showError(message) {
  questionsContainer.innerHTML = '<div class="game-card error-card">' +
    '<div class="error-icon"><i class="fa-solid fa-triangle-exclamation"></i></div>' +
    '<h3 class="error-title">Oops! Something went wrong</h3>' +
    '<p class="error-message">' + message + '</p>' +
    '<button class="btn-play retry-btn"><i class="fa-solid fa-rotate-right"></i> Try Again</button>' +
  '</div>';
  let retryBtn = questionsContainer.querySelector('.retry-btn');
  if (retryBtn) {
    retryBtn.addEventListener('click', resetToStart);
  }
}

function validateForm() {
  let val = questionsNumber.value;
  if (!val) {
    return { isValid: false, error: 'Please enter the number of questions.' };
  }
  let num = Number(val);
  if (num < 1 || num > 50) {
    return { isValid: false, error: 'Please enter a number between 1 and 50.' };
  }
  return { isValid: true, error: null };
}

function showFormError(message) {
  let oldError = quizOptionsForm.querySelector('.form-error');
  if (oldError) {
    oldError.remove();
  }

  let errorDiv = document.createElement('div');
  errorDiv.className = 'form-error';
  errorDiv.innerHTML = '<i class="fa-solid fa-circle-exclamation"></i> ' + message;
  startQuizBtn.insertAdjacentElement('beforebegin', errorDiv);

  setTimeout(function () {
    if (errorDiv.parentNode) {
      errorDiv.remove();
    }
  }, 3000);
}

function resetToStart() {
  questionsContainer.innerHTML = '';
  quizOptionsForm.reset();
  quizOptionsForm.classList.remove('hidden');
  currentQuiz = null;
}

async function startQuiz() {
  let validation = validateForm();
  if (!validation.isValid) {
    showFormError(validation.error);
    return;
  }

  let playerName = playerNameInput.value || 'Player';
  let category = categoryInput.value;
  let difficulty = difficultyOptions.value;
  let numQuestions = Number(questionsNumber.value);

  currentQuiz = new Quiz(category, difficulty, numQuestions, playerName);
  quizOptionsForm.classList.add('hidden');
  showLoading();

  try {
    await currentQuiz.getQuestions();
    hideLoading();
    let q = new Question(currentQuiz, questionsContainer, resetToStart);
    q.displayQuestion();
  } catch (err) {
    hideLoading();
    showError('Failed to load questions. Please try again.');
  }
}

startQuizBtn.addEventListener('click', startQuiz);
questionsNumber.addEventListener('keydown', function (e) {
  if (e.key === 'Enter') {
    e.preventDefault();
    startQuiz();
  }
});
