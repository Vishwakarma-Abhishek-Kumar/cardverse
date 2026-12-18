import type { QuizQuestion } from '../../engine/types'

export const quiz: QuizQuestion[] = [
  {
    id: 'q-score',
    question: { en: 'You bid 3 and take exactly 3 tricks. How many points?', hi: 'आपने 3 बोले और ठीक 3 हाथ बनाए। कितने अंक मिलेंगे?' },
    options: [
      { en: '13', hi: '13' },
      { en: '3', hi: '3' },
      { en: '30', hi: '30' },
      { en: '10', hi: '10' },
    ],
    correct: 0,
    explanation: { en: 'An exact bid scores 10 plus the bid: 10 + 3 = 13.', hi: 'ठीक बोली पर 10 के साथ बोली जितने अंक: 10 + 3 = 13।' },
  },
  {
    id: 'q-miss',
    question: { en: 'You bid 2 but take 3 tricks. What do you score?', hi: 'आपने 2 बोले लेकिन 3 हाथ बन गए। कितने अंक?' },
    options: [
      { en: '0', hi: '0' },
      { en: '12', hi: '12' },
      { en: '3', hi: '3' },
      { en: 'Minus 1', hi: 'माइनस 1' },
    ],
    correct: 0,
    explanation: { en: 'Taking more tricks than you bid is a miss, just like taking fewer.', hi: 'बोली से ज़्यादा हाथ बनाना भी उतनी ही चूक है जितना कम बनाना।' },
  },
  {
    id: 'q-follow',
    question: { en: 'Hearts are led and you hold a Heart. What must you play?', hi: 'पान चला गया है और आपके पास पान है। आपको क्या चलना होगा?' },
    options: [
      { en: 'A Heart', hi: 'पान' },
      { en: 'A trump', hi: 'ट्रंप' },
      { en: 'Any card', hi: 'कोई भी पत्ता' },
      { en: 'Your highest card', hi: 'सबसे बड़ा पत्ता' },
    ],
    correct: 0,
    explanation: { en: 'You must follow suit whenever you can.', hi: 'जब तक वह रंग है, वही चलना ज़रूरी है।' },
  },
  {
    id: 'q-trump',
    question: { en: 'Spades are trump. Diamonds are led with the Ace, and someone plays the 2 of Spades. Who wins?', hi: 'हुकुम ट्रंप है। ईंट का इक्का चला गया, और किसी ने हुकुम की दुक्की चल दी। कौन जीता?' },
    options: [
      { en: 'The 2 of Spades', hi: 'हुकुम की दुक्की' },
      { en: 'The Ace of Diamonds', hi: 'ईंट का इक्का' },
      { en: 'Whoever played last', hi: 'जिसने आखिर में चला' },
      { en: 'Nobody — replay it', hi: 'कोई नहीं — फिर से' },
    ],
    correct: 0,
    explanation: { en: 'Any trump beats every card of another suit.', hi: 'कोई भी ट्रंप दूसरे रंग के हर पत्ते को काटता है।' },
  },
  {
    id: 'q-hook',
    question: { en: 'Five tricks this round. The others bid 4 in total. Which bid is the dealer NOT allowed?', hi: 'इस दौर में पाँच हाथ हैं। बाकी सबकी बोली मिलाकर 4 है। डीलर कौन-सी बोली नहीं लगा सकता?' },
    options: [
      { en: '1', hi: '1' },
      { en: '0', hi: '0' },
      { en: '2', hi: '2' },
      { en: '5', hi: '5' },
    ],
    correct: 0,
    explanation: { en: '4 + 1 = 5 would match the number of tricks, which the dealer may not do.', hi: '4 + 1 = 5 हाथों की गिनती के बराबर हो जाता, जो डीलर के लिए मना है।' },
  },
]
