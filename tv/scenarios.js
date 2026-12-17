'use strict';

window.TV_SCENARIOS = [
  {
    name: 'NN Playground', demo: 'nn-playground', url: '../nn-playground/', duration: 60000,
    steps: [
      { action: 'wait', ms: 1000 },
      { action: 'click', selector: '#genLinear' },
      { action: 'wait', ms: 1000 },
      { action: 'click', selector: '#trainLinear' },
      { action: 'wait', ms: 15000 },
      { action: 'wait', ms: 1000 },
      { action: 'click', selector: '#genXOR' },
      { action: 'wait', ms: 1000 },
      { action: 'click', selector: '#trainLinear' },
      { action: 'wait', ms: 15000 },
      { action: 'wait', ms: 1000 },
      { action: 'click', selector: '#genXOR' },
      { action: 'wait', ms: 1000 },
      { action: 'click', selector: '#trainNN' },
      { action: 'wait', ms: 30000 },
    ]
  },
  {
    name: 'Frequences ngrammes', demo: 'frequences-ngrammes', url: '../frequences-ngrammes/', duration: 90000, waitForCompletion: true,
    steps: [
      { action: 'wait', ms: 1000 },
      { action: 'click', selector: '#searchStart' },
      { action: 'waitForText', selector: '#searchStatus', text: 'Terminee, 100 %', timeout: 60000 },
      { action: 'wait', ms: 5000 }
    ]
  },
  {
    name: 'Bruteforce', demo: 'bruteforce', url: '../bruteforce/', duration: 30000,
    steps: [
      { action: 'wait', ms: 1000 },
      { action: 'type', selector: '#password', text: '456321' },
      { action: 'wait', ms: 1000 },
      { action: 'click', selector: '#start' },
    ]
  },
  {
    name: 'Fourmis', demo: 'fourmis', url: '../fourmis/', duration: 30000,
    steps: [
      { action: 'type', selector: '#speed', text: '3' },
      { action: 'click', selector: '#restart' },
      { action: 'click', selector: '#skip' }
    ]
  },
  {
    name: 'Creatures', demo: 'creatures', url: '../creatures/', duration: 45000,
    steps: [
      { action: 'type', selector: '#speed', text: '3' },
      { action: 'type', selector: '#pop', text: '75' },
      { action: 'click', selector: '#restart' }
    ]
  }
];
