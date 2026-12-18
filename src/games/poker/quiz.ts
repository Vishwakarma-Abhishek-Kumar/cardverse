import type { QuizQuestion } from '../../engine/types'

export const quiz: QuizQuestion[] = [
  {
    id: 'q-rank',
    question: { en: 'Which hand is stronger?', hi: 'कौन-सा हाथ ज़्यादा ताकतवर है?' },
    options: [
      { en: 'Flush', hi: 'फ़्लश' },
      { en: 'Straight', hi: 'स्ट्रेट' },
      { en: 'Three of a kind', hi: 'तीन एक जैसे' },
      { en: 'Two pair', hi: 'दो जोड़ी' },
    ],
    correct: 0,
    explanation: { en: 'A flush beats a straight, which beats three of a kind, which beats two pair.', hi: 'फ़्लश स्ट्रेट से ऊपर, स्ट्रेट तीन एक जैसे से ऊपर, और वह दो जोड़ी से ऊपर।' },
  },
  {
    id: 'q-cards',
    question: { en: 'How many cards make a poker hand?', hi: 'पोकर का हाथ कितने पत्तों का होता है?' },
    options: [
      { en: 'Five — the best five of your seven', hi: 'पाँच — आपके सात में से सबसे अच्छे पाँच' },
      { en: 'Two', hi: 'दो' },
      { en: 'Seven', hi: 'सात' },
      { en: 'Three', hi: 'तीन' },
    ],
    correct: 0,
    explanation: { en: 'You combine your two hole cards with the five shared cards and use the best five.', hi: 'दो होल कार्ड और पाँच साझा पत्तों में से सबसे अच्छे पाँच गिने जाते हैं।' },
  },
  {
    id: 'q-check',
    question: { en: 'Someone has already bet. Which move is NOT allowed?', hi: 'किसी ने बेट लगा दी है। कौन-सा कदम मना है?' },
    options: [
      { en: 'Check', hi: 'चेक' },
      { en: 'Call', hi: 'कॉल' },
      { en: 'Raise', hi: 'रेज़' },
      { en: 'Fold', hi: 'फ़ोल्ड' },
    ],
    correct: 0,
    explanation: { en: 'You can only check when nobody has bet in this round.', hi: 'चेक तभी कर सकते हैं जब इस दौर में किसी ने बेट न लगाई हो।' },
  },
  {
    id: 'q-flop',
    question: { en: 'How many shared cards are turned up on the flop?', hi: 'फ़्लॉप पर कितने साझा पत्ते खुलते हैं?' },
    options: [
      { en: 'Three', hi: 'तीन' },
      { en: 'One', hi: 'एक' },
      { en: 'Five', hi: 'पाँच' },
      { en: 'Two', hi: 'दो' },
    ],
    correct: 0,
    explanation: { en: 'Three on the flop, then one on the turn and one on the river.', hi: 'फ़्लॉप पर तीन, फिर टर्न पर एक और रिवर पर एक।' },
  },
  {
    id: 'q-fold',
    question: { en: 'Everyone folds to your bet. What happens?', hi: 'आपकी बेट पर बाकी सबने पत्ते छोड़ दिए। अब क्या?' },
    options: [
      { en: 'You win the pot without showing your cards', hi: 'आप बिना पत्ते दिखाए पॉट जीत जाते हैं' },
      { en: 'You must show your cards to win', hi: 'जीतने के लिए पत्ते दिखाने पड़ेंगे' },
      { en: 'The hand is replayed', hi: 'बाज़ी दोबारा होती है' },
      { en: 'The pot is split', hi: 'पॉट बँट जाता है' },
    ],
    correct: 0,
    explanation: { en: 'The last player left takes the pot; nobody gets to see their cards.', hi: 'अकेला बचा खिलाड़ी पॉट ले जाता है; उसके पत्ते कोई नहीं देखता।' },
  },
]
