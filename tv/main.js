'use strict';
(() => {
  const screen = document.getElementById('screen');
  const interstitial = document.getElementById('interstitial');
  const message = document.getElementById('message');
  const next = document.getElementById('next');
  const scenarios = window.TV_SCENARIOS || [];
  const fast = new URLSearchParams(location.search).has('fast');
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  const timeout = 8000;

  async function waitFor(doc, selector, limit = timeout) {
    const end = Date.now() + limit;
    while (Date.now() < end) {
      const el = doc.querySelector(selector);
      if (el) return el;
      await pause(100);
    }
    throw new Error('Timeout waiting for selector ' + selector);
  }

  async function runStep(doc, step) {
    if (step.action === 'wait') return pause(step.ms || 0);
    const el = await waitFor(doc, step.selector, step.timeout || timeout);
    if (step.action === 'waitFor') return;
    if (step.action === 'waitForText') {
      const end = Date.now() + (step.timeout || timeout);
      while (Date.now() < end) {
        if (el.textContent.trim() === step.text) return;
        await pause(200);
      }
      throw new Error('Timeout waiting for text in ' + step.selector);
    }
    if (step.action === 'click') { el.click(); return; }
    if (step.action === 'type') {
      el.value = step.text;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
    if (step.action === 'select') {
      el.value = step.value;
      if (el.value !== step.value) throw new Error('Value unavailable for ' + step.selector);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
    throw new Error('Unknown action: ' + step.action);
  }

  async function runScenario(scenario) {
    screen.hidden = false;
    interstitial.hidden = true;
    const load = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Demo load timed out')), timeout);
      screen.onload = () => { clearTimeout(timer); resolve(); };
      screen.onerror = () => { clearTimeout(timer); reject(new Error('Demo load failed')); };
    });
    const scenarioStarted = Date.now();
    screen.src = scenario.url;
    try {
      await load;
      const doc = screen.contentDocument;
      if (!doc) throw new Error('Cannot access iframe content');
      //await pause(1000);
      for (const step of scenario.steps) await runStep(doc, step);
      const duration = fast ? 400 : scenario.duration;
      const remaining = duration - (Date.now() - scenarioStarted);
      if (!scenario.waitForCompletion && remaining > 0) await pause(remaining);
      console.info('[tv] OK ' + scenario.name);
    } catch (error) {
      console.error('[tv] Failed ' + scenario.name + ':', error);
    }
    screen.onload = null;
    screen.hidden = true;
    interstitial.hidden = false;
    message.textContent = "C'était : demos.ensisa.eu/" + scenario.demo + "\ngithub.com/Cyril-Meyer-ENSISA";
    await pause(fast ? 150 : 5000);
  }

  async function play() {
    if (!scenarios.length) {
      console.error('[tv] No scenarios configured');
      return;
    }
    try {
      if ('wakeLock' in navigator) await navigator.wakeLock.request('screen');
    } catch (error) { console.info('[tv] Wake Lock unavailable:', error); }
    for (const scenario of scenarios) await runScenario(scenario);
    location.reload();
  }
  play();
})();
