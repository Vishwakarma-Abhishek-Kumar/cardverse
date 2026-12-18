import type { QuizQuestion } from '../../engine/types'

export const quiz: QuizQuestion[] = [
  {
    id: 'q-partner',
    question: { en: 'Who is your partner in Mendi?', hi: 'मेंडी में आपका साथी कौन होता है?' },
    options: [
      { en: 'The player sitting opposite you', hi: 'आपके ठीक सामने बैठा खिलाड़ी' },
      { en: 'The player on your left', hi: 'आपकी बाईं ओर वाला' },
      { en: 'The dealer', hi: 'डीलर' },
      { en: 'Nobody — everyone plays alone', hi: 'कोई नहीं — सब अकेले खेलते हैं' },
    ],
    correct: 0,
    explanation: { en: 'Partners sit across the table from each other.', hi: 'साथी मेज़ पर आमने-सामने बैठते हैं।' },
  },
  {
    id: 'q-goal',
    question: { en: 'Which cards decide who wins a round?', hi: 'दौर की जीत कौन-से पत्ते तय करते हैं?' },
    options: [
      { en: 'The four tens', hi: 'चारों दहले' },
      { en: 'The four Aces', hi: 'चारों इक्के' },
      { en: 'The Jokers', hi: 'जोकर' },
      { en: 'The last trick', hi: 'आखिरी हाथ' },
    ],
    correct: 0,
    explanation: { en: 'Capture three or four tens to win; with a 2–2 split, 7 tricks decide.', hi: 'तीन या चार दहले जीतिए; दो-दो हों तो 7 हाथ फ़ैसला करते हैं।' },
  },
  {
    id: 'q-cut',
    question: { en: 'In cut hukum, when is the trump decided?', hi: 'कट हुकुम में ट्रंप कब तय होता है?' },
    options: [
      { en: 'The first time a player cannot follow suit', hi: 'जब पहली बार कोई वह रंग नहीं चल पाता' },
      { en: 'Before the deal', hi: 'पत्ते बँटने से पहले' },
      { en: 'By the dealer, after the deal', hi: 'डीलर, पत्ते बाँटने के बाद' },
      { en: 'There is never a trump', hi: 'ट्रंप कभी होता ही नहीं' },
    ],
    correct: 0,
    explanation: { en: 'The suit of that first off-suit card becomes trump.', hi: 'उस पहले अलग रंग के पत्ते का रंग ट्रंप बन जाता है।' },
  },
  {
    id: 'q-split',
    question: { en: 'Each team has two tens. Your team won 8 tricks. Who wins?', hi: 'दोनों टीमों के पास दो-दो दहले हैं। आपकी टीम ने 8 हाथ जीते। जीत किसकी?' },
    options: [
      { en: 'Your team', hi: 'आपकी टीम' },
      { en: 'The other team', hi: 'दूसरी टीम' },
      { en: 'It is a draw', hi: 'बराबरी' },
      { en: 'The dealer’s team', hi: 'डीलर की टीम' },
    ],
    correct: 0,
    explanation: { en: 'With tens split 2–2, the team with 7 or more tricks wins.', hi: 'दहले दो-दो हों, तो 7 या ज़्यादा हाथ वाली टीम जीतती है।' },
  },
  {
    id: 'q-mendikot',
    question: { en: 'What is a “Mendikot”?', hi: '“मेंडीकोट” क्या है?' },
    options: [
      { en: 'Capturing all four tens', hi: 'चारों दहले जीतना' },
      { en: 'Winning one trick', hi: 'एक हाथ जीतना' },
      { en: 'Dealing the cards', hi: 'पत्ते बाँटना' },
      { en: 'Choosing trump', hi: 'ट्रंप चुनना' },
    ],
    correct: 0,
    explanation: { en: 'All four tens is a Mendikot; all 13 tricks is a whitewash.', hi: 'चारों दहले मेंडीकोट हैं; सारे 13 हाथ वाइटवॉश।' },
  },
]
