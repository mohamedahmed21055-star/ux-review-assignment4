export default class Quiz {
  constructor(category, difficulty, numberOfQuestions, playerName) {
    this.category = category;
    this.difficulty = difficulty;
    this.numberOfQuestions = Number(numberOfQuestions);
    this.playerName = playerName;
    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;
  }

  buildApiUrl() {
    let url = "https://opentdb.com/api.php?amount=" + this.numberOfQuestions;
    if (this.category !== "" && this.category !== null && this.category !== undefined) {
      url += "&category=" + this.category;
    }
    if (this.difficulty !== "" && this.difficulty !== null && this.difficulty !== undefined) {
      url += "&difficulty=" + this.difficulty;
    }
    return url;
  }

  async getQuestions() {
    let response = await fetch(this.buildApiUrl());
    if (!response.ok) {
      throw new Error("Error fetching data");
    }
    let data = await response.json();
    if (data.response_code === 0 && data.results && data.results.length > 0) {
      this.questions = data.results;
      return this.questions;
    }
    throw new Error("Failed to get questions");
  }

  incrementScore() {
    this.score += 1;
  }

  getCurrentQuestion() {
    if (this.currentQuestionIndex >= 0 && this.currentQuestionIndex < this.questions.length) {
      return this.questions[this.currentQuestionIndex];
    }
    return null;
  }

  nextQuestion() {
    this.currentQuestionIndex += 1;
    if (this.currentQuestionIndex < this.questions.length) {
      return true;
    }
    return false;
  }

  isComplete() {
    return this.currentQuestionIndex >= this.questions.length;
  }

  getScorePercentage() {
    return Math.round((this.score / this.numberOfQuestions) * 100);
  }

  saveHighScore() {
    let scores = this.getHighScores();
    let newScore = {
      name: this.playerName,
      score: this.score,
      total: this.numberOfQuestions,
      percentage: this.getScorePercentage(),
      difficulty: this.difficulty,
      date: new Date().toLocaleDateString()
    };
    scores.push(newScore);
    scores.sort(function (a, b) {
      return b.percentage - a.percentage;
    });
    scores = scores.slice(0, 10);
    try {
      localStorage.setItem("quizHighScores", JSON.stringify(scores));
    } catch (e) {}
  }

  getHighScores() {
    try {
      let data = localStorage.getItem("quizHighScores");
      if (data) {
        return JSON.parse(data);
      }
      return [];
    } catch (e) {
      return [];
    }
  }

  isHighScore() {
    let scores = this.getHighScores();
    if (scores.length < 10) {
      return true;
    }
    let lastScore = scores[scores.length - 1];
    return this.getScorePercentage() > lastScore.percentage;
  }

  endQuiz() {
    let percentage = this.getScorePercentage();
    let isHigh = this.isHighScore();
    if (isHigh) {
      this.saveHighScore();
    }
    let scores = this.getHighScores();
    let listHtml = "";
    for (let i = 0; i < scores.length; i++) {
      let rank = "";
      if (i === 0) rank = "gold";
      else if (i === 1) rank = "silver";
      else if (i === 2) rank = "bronze";

      listHtml += '<li class="leaderboard-item ' + rank + '">' +
        '<span class="leaderboard-rank">#' + (i + 1) + '</span>' +
        '<span class="leaderboard-name">' + scores[i].name + '</span>' +
        '<span class="leaderboard-score">' + scores[i].percentage + '%</span>' +
        '</li>';
    }

    let badgeHtml = "";
    if (isHigh) {
      badgeHtml = '<div class="new-record-badge"><i class="fa-solid fa-star"></i> New High Score!</div>';
    }

    return '<div class="game-card results-card">' +
      '<h2 class="results-title">Quiz Complete!</h2>' +
      '<p class="results-score-display">' + this.score + '/' + this.numberOfQuestions + '</p>' +
      '<p class="results-percentage">' + percentage + '% Accuracy</p>' +
      badgeHtml +
      '<div class="leaderboard">' +
        '<h4 class="leaderboard-title"><i class="fa-solid fa-trophy"></i> Leaderboard</h4>' +
        '<ul class="leaderboard-list">' + listHtml + '</ul>' +
      '</div>' +
      '<div class="action-buttons">' +
        '<button class="btn-restart"><i class="fa-solid fa-rotate-right"></i> Play Again</button>' +
      '</div>' +
    '</div>';
  }
}
