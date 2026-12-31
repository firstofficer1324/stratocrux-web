(() => {
  'use strict';

  const settingContent = {
    qnh: {
      code: 'QNH',
      number: 'LOCAL PRESSURE REDUCED TO SEA LEVEL',
      dial: 'Airport elevation on the ground',
      title: 'Altitude above mean sea level',
      text: 'QNH is the local pressure setting corrected to mean sea level. At the airport reference point, an altimeter set to QNH indicates the aerodrome elevation above mean sea level. In flight, the indication is referenced to mean sea level, subject to pressure and temperature errors.',
      example: 'ON THE RUNWAY → THE DIAL SHOWS AIRPORT ELEVATION ABOVE MSL'
    },
    qfe: {
      code: 'QFE',
      number: 'PRESSURE AT THE AIRFIELD DATUM',
      dial: 'Approximately zero at its reference point',
      title: 'Height above the airfield datum',
      text: 'QFE is the pressure setting associated with a defined airfield reference datum. When set at that datum, the altimeter indicates approximately zero. In flight, it indicates height above that datum. Use QFE only where local procedures specify it.',
      example: 'AT THE DEFINED AIRFIELD DATUM → THE DIAL READS APPROXIMATELY ZERO'
    },
    qne: {
      code: 'STANDARD',
      number: '1013.25 hPa / 29.92 inHg',
      dial: 'Common pressure datum for flight levels',
      title: 'Pressure altitude / flight levels',
      text: 'The standard setting uses 1013.25 hPa (commonly rounded to 1013.2 hPa) or 29.92 inHg. Above the transition layer, vertical position is expressed as a flight level referenced to standard pressure. The transition altitude and level vary by region.',
      example: 'STANDARD PRESSURE → FLIGHT LEVEL REFERENCE'
    }
  };

  const settingTabs = [...document.querySelectorAll('[data-alt-setting]')];
  const settingPanel = document.getElementById('al-setting-panel');
  settingTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const selected = settingContent[tab.dataset.altSetting];
      if (!selected) return;
      settingTabs.forEach((item) => {
        const active = item === tab;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-selected', String(active));
      });
      settingPanel.setAttribute('aria-labelledby', tab.id);
      document.getElementById('al-setting-code').textContent = selected.code;
      document.getElementById('al-setting-number').textContent = selected.number;
      document.getElementById('al-setting-dial').textContent = selected.dial;
      document.getElementById('al-setting-title').textContent = selected.title;
      document.getElementById('al-setting-text').textContent = selected.text;
      document.getElementById('al-setting-example').textContent = selected.example;
    });
  });

  const pressureSlider = document.getElementById('al-pressure-delta');
  const pressureDeltaOutput = document.getElementById('al-pressure-delta-output');
  const pressureError = document.getElementById('al-pressure-error');
  const pressureTrue = document.getElementById('al-pressure-true');
  const pressureExplanation = document.getElementById('al-pressure-explanation');
  function updatePressure() {
    const delta = Number(pressureSlider.value);
    const estimatedError = delta * 30;
    const estimatedTrue = 6000 - estimatedError;
    pressureDeltaOutput.textContent = `${delta} hPa`;
    pressureError.textContent = `≈ ${estimatedError.toLocaleString('en-US')} ft`;
    pressureTrue.textContent = `≈ ${estimatedTrue.toLocaleString('en-US')} ft`;
    if (delta === 0) {
      pressureExplanation.textContent = 'With no pressure difference between the selected setting and the local pressure, this simplified example shows no pressure-setting error. Other instrument and temperature errors may still exist.';
    } else {
      pressureExplanation.textContent = `Using the video's simplified rule of thumb, a ${delta} hPa decrease represents roughly ${estimatedError.toLocaleString('en-US')} ft of indication error. The aircraft could be about ${estimatedError.toLocaleString('en-US')} ft lower than the dial suggests.`;
    }
  }
  pressureSlider.addEventListener('input', updatePressure);
  updatePressure();

  const temperatureStates = {
    cold: {
      title: 'True altitude is lower than indicated',
      text: 'In colder-than-standard air, a given pressure surface is physically lower than the standard-atmosphere model suggests. The altimeter can therefore over-read true altitude.'
    },
    standard: {
      title: 'The standard model is the reference',
      text: 'At standard-atmosphere conditions, pressure levels follow the model used to calibrate the altimeter. This does not remove instrument, position or other operational errors.'
    },
    warm: {
      title: 'True altitude is higher than indicated',
      text: 'In warmer-than-standard air, pressure surfaces are spaced farther apart vertically. At a given indicated altitude, true altitude is generally higher than the indication.'
    }
  };
  const tempButtons = [...document.querySelectorAll('[data-alt-temp]')];
  tempButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const state = temperatureStates[button.dataset.altTemp];
      if (!state) return;
      tempButtons.forEach((item) => {
        const active = item === button;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      document.getElementById('al-temp-title').textContent = state.title;
      document.getElementById('al-temp-copy').textContent = state.text;
    });
  });

  const quiz = document.querySelector('[data-altimeter-quiz]');
  const answers = ['over', 'lower', 'qfe', 'mda'];
  const explanations = [
    'Correct. The altimeter can indicate higher than the aircraft’s true altitude when moving from high to low pressure without updating the setting.',
    'Correct. In colder-than-standard air, true altitude is generally lower than indicated altitude.',
    'Correct. QFE sets the altimeter to approximately zero at its defined airfield datum.',
    'Correct. The NTSB identified failure to maintain the required minimum descent altitude until the required runway visual references were in sight as the probable cause.'
  ];
  quiz.addEventListener('submit', (event) => {
    event.preventDefault();
    let score = 0;
    const fieldsets = [...quiz.querySelectorAll('fieldset[data-al-question]')];
    const unanswered = fieldsets.some((fieldset) => !fieldset.querySelector('input:checked'));
    if (unanswered) {
      document.querySelector('[data-al-quiz-feedback]').textContent = 'Answer all four questions before checking your result.';
      document.querySelector('[data-al-quiz-feedback]').className = '';
      return;
    }
    fieldsets.forEach((fieldset, index) => {
      const selected = fieldset.querySelector('input:checked')?.value;
      const correct = selected === answers[index];
      fieldset.classList.toggle('is-correct', correct);
      fieldset.classList.toggle('is-incorrect', !correct);
      if (correct) score += 1;
    });
    const feedback = document.querySelector('[data-al-quiz-feedback]');
    feedback.textContent = score === answers.length
      ? `Excellent. ${score}/${answers.length} correct. You can explain the key altimeter ideas.`
      : `${score}/${answers.length} correct. Review the highlighted questions and revisit the related sections.`;
    feedback.className = score === answers.length ? 'al-quiz-feedback-good' : 'al-quiz-feedback-bad';
  });
})();
