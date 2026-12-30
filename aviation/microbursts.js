(function () {
  "use strict";
  var panel = document.querySelector(".mb-encounter-panel");
  if (panel) {
    var stages = {
      headwind: {
        count: "01 / 03",
        kicker: "PHASE 01 / PERFORMANCE INCREASE",
        title: "The first change can feel helpful.",
        text: "A headwind can initially increase the aircraft's airspeed and performance. That apparent improvement is part of the sequence, not proof that the air ahead is safe.",
        note: "Watch for the transition. The next part of the wind field can be very different."
      },
      downdraft: {
        count: "02 / 03",
        kicker: "PHASE 02 / DOWNWARD AIRFLOW",
        title: "The air itself is moving down.",
        text: "The aircraft can encounter a strong descending current. This vertical component can add to the loss of performance and reduce the aircraft's available margin above the ground.",
        note: "The downdraft is not simply a change in horizontal wind direction. It is a vertical part of the same hazardous event."
      },
      tailwind: {
        count: "03 / 03",
        kicker: "PHASE 03 / PERFORMANCE DECREASE",
        title: "The wind can then turn against the aircraft.",
        text: "A tailwind component can reduce indicated airspeed and performance. Combined with the downdraft, the change can become critical at low altitude.",
        note: "FAA guidance describes the headwind, downdraft and tailwind sequence as a serious low-altitude hazard."
      }
    };
    var buttons = Array.prototype.slice.call(panel.querySelectorAll("[data-stage-select]"));
    function setStage(name) {
      var data = stages[name];
      if (!data) return;
      panel.setAttribute("data-stage", name);
      panel.querySelector("[data-stage-count]").textContent = data.count;
      panel.querySelector("[data-stage-kicker]").textContent = data.kicker;
      panel.querySelector("[data-stage-title]").textContent = data.title;
      panel.querySelector("[data-stage-text]").textContent = data.text;
      panel.querySelector("[data-stage-note]").firstChild.textContent = data.note + " ";
      buttons.forEach(function (button) {
        var active = button.getAttribute("data-stage-select") === name;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
    }
    buttons.forEach(function (button) {
      button.addEventListener("click", function () { setStage(button.getAttribute("data-stage-select")); });
    });
  }

  var quiz = document.querySelector("[data-microburst-quiz]");
  if (quiz) {
    var answers = ["1", "0", "2"];
    quiz.addEventListener("submit", function (event) {
      event.preventDefault();
      var score = 0;
      var complete = true;
      answers.forEach(function (answer, index) {
        var field = quiz.querySelector('[data-mb-question="' + index + '"]');
        var selected = field.querySelector('input[type="radio"]:checked');
        field.classList.remove("is-correct", "is-incorrect");
        if (!selected) {
          complete = false;
          field.classList.add("is-incorrect");
        } else if (selected.value === answer) {
          score += 1;
          field.classList.add("is-correct");
        } else {
          field.classList.add("is-incorrect");
        }
      });
      var feedback = quiz.querySelector("[data-mb-quiz-feedback]");
      if (!complete) feedback.textContent = "Answer all three questions, then check again.";
      else if (score === 3) feedback.textContent = "3/3. Excellent. You understand the encounter sequence, visual clues and the need for approved procedures.";
      else feedback.textContent = score + "/3 correct. Review the highlighted questions and try again.";
    });
  }
})();
