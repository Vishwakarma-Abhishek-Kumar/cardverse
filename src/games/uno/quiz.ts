import type { QuizQuestion } from '../../engine/types'
import type { Variant } from './rules'

const shared: QuizQuestion[] = [
  {
    id: 'q-match',
    question: { en: 'A Red 5 is on top of the pile. Which card can you play?', hi: 'ढेर के ऊपर लाल 5 है। आप कौन-सा पत्ता चल सकते हैं?' },
    options: [
      { en: 'Blue 5', hi: 'नीला 5' },
      { en: 'Green 8', hi: 'हरा 8' },
      { en: 'Yellow 2', hi: 'पीला 2' },
      { en: 'None of them', hi: 'इनमें से कोई नहीं' },
    ],
    correct: 0,
    explanation: {
      en: 'Cards match by colour, number or symbol. The Blue 5 has the same number, so it can be played.',
      hi: 'पत्ते रंग, अंक या निशान से मेल खाते हैं। नीले 5 का अंक वही है, इसलिए वह चल सकता है।',
    },
  },
  {
    id: 'q-uno',
    question: { en: 'When do you call “UNO!”?', hi: '“ऊनो!” कब बोलते हैं?' },
    options: [
      { en: 'When you play your second-to-last card', hi: 'जब आप अपना आखिरी से पहला पत्ता चलते हैं' },
      { en: 'When you play a Wild', hi: 'जब आप वाइल्ड चलते हैं' },
      { en: 'At the start of every turn', hi: 'हर बारी की शुरुआत में' },
      { en: 'Only when you win', hi: 'सिर्फ़ जीतने पर' },
    ],
    correct: 0,
    explanation: {
      en: 'Call it as you go down to one card. If you are caught without calling, you draw two cards.',
      hi: 'जब आपके पास एक पत्ता बचे, तभी बोलिए। बिना बोले पकड़े गए तो दो पत्ते उठाने पड़ते हैं।',
    },
  },
  {
    id: 'q-reverse2',
    question: { en: 'With only two players, what does a Reverse do?', hi: 'सिर्फ़ दो खिलाड़ी हों तो रिवर्स क्या करता है?' },
    options: [
      { en: 'It works like a Skip: you play again', hi: 'स्किप की तरह काम करता है: आप फिर से चलते हैं' },
      { en: 'Nothing at all', hi: 'कुछ भी नहीं' },
      { en: 'The other player draws two', hi: 'दूसरा खिलाड़ी दो पत्ते उठाता है' },
      { en: 'Both players swap hands', hi: 'दोनों खिलाड़ी हाथ बदल लेते हैं' },
    ],
    correct: 0,
    explanation: {
      en: 'Reversing the direction between two players brings the turn straight back to you.',
      hi: 'दो खिलाड़ियों के बीच दिशा उलटने से बारी सीधे आपके पास लौट आती है।',
    },
  },
]

const special: Record<Variant, QuizQuestion[]> = {
  classic: [
    {
      id: 'q-wild4',
      question: { en: 'What happens when someone plays a Wild Draw Four on you?', hi: 'जब कोई आप पर वाइल्ड +4 चले, तो क्या होता है?' },
      options: [
        { en: 'You draw four cards and miss your turn', hi: 'आप चार पत्ते उठाते हैं और बारी गँवाते हैं' },
        { en: 'You draw four cards, then play', hi: 'आप चार पत्ते उठाकर फिर चलते हैं' },
        { en: 'Everyone draws one card', hi: 'सब एक-एक पत्ता उठाते हैं' },
        { en: 'You choose the next colour', hi: 'अगला रंग आप चुनते हैं' },
      ],
      correct: 0,
      explanation: {
        en: 'The player of the Wild Draw Four chooses the colour; you pick up four and your turn is skipped.',
        hi: 'वाइल्ड +4 चलने वाला रंग चुनता है; आप चार पत्ते उठाते हैं और आपकी बारी छूट जाती है।',
      },
    },
    {
      id: 'q-score',
      question: { en: 'How many points is a Wild worth to the round winner?', hi: 'दौर जीतने वाले को एक वाइल्ड के कितने अंक मिलते हैं?' },
      options: [
        { en: '50', hi: '50' },
        { en: '20', hi: '20' },
        { en: '10', hi: '10' },
        { en: '0', hi: '0' },
      ],
      correct: 0,
      explanation: { en: 'Wilds are worth 50, action cards 20, and number cards their face value.', hi: 'वाइल्ड के 50, एक्शन पत्तों के 20, और अंक वाले पत्तों के उतने ही अंक।' },
    },
  ],
  flip: [
    {
      id: 'q-flip',
      question: { en: 'What does a Flip card turn over?', hi: 'फ़्लिप पत्ता क्या-क्या पलटता है?' },
      options: [
        { en: 'Every hand, the draw pile and the discard pile', hi: 'हर हाथ, खींचने का ढेर और फेंका गया ढेर' },
        { en: 'Only the card on top', hi: 'सिर्फ़ ऊपर वाला पत्ता' },
        { en: 'Only your own hand', hi: 'सिर्फ़ आपका हाथ' },
        { en: 'Nothing — it is a Skip', hi: 'कुछ नहीं — यह स्किप है' },
      ],
      correct: 0,
      explanation: { en: 'The whole game switches sides at once.', hi: 'पूरा खेल एक साथ दूसरी साइड पर चला जाता है।' },
    },
    {
      id: 'q-dark',
      question: { en: 'On the Dark side, what replaces Draw One?', hi: 'डार्क साइड पर +1 की जगह क्या होता है?' },
      options: [
        { en: 'Draw Five', hi: '+5' },
        { en: 'Draw Two', hi: '+2' },
        { en: 'Skip', hi: 'स्किप' },
        { en: 'Nothing', hi: 'कुछ नहीं' },
      ],
      correct: 0,
      explanation: { en: 'Dark-side penalties are much harsher: Draw Five, Skip Everyone and Wild Draw Colour.', hi: 'डार्क साइड की सज़ाएँ कहीं सख़्त हैं: +5, सबको स्किप और “वाइल्ड — रंग आने तक खींचो”।' },
    },
  ],
  nomercy: [
    {
      id: 'q-stack',
      question: { en: 'A Draw Four is played on you. You hold a Wild Draw Six. What can you do?', hi: 'आप पर +4 चला गया। आपके पास वाइल्ड +6 है। आप क्या कर सकते हैं?' },
      options: [
        { en: 'Stack it — the next player faces 10', hi: 'उसे जोड़ दीजिए — अगले खिलाड़ी पर 10 आ जाएँगे' },
        { en: 'Nothing — draw four', hi: 'कुछ नहीं — चार पत्ते उठाइए' },
        { en: 'Play it only after drawing', hi: 'पत्ते उठाने के बाद ही चल सकते हैं' },
        { en: 'Swap hands', hi: 'हाथ बदल लीजिए' },
      ],
      correct: 0,
      explanation: { en: 'You may stack a draw card of equal or higher value, passing the total on.', hi: 'बराबर या ज़्यादा वाला खींचने का पत्ता जोड़कर आप पूरा जोड़ आगे बढ़ा सकते हैं।' },
    },
    {
      id: 'q-mercy',
      question: { en: 'What happens when a player reaches 25 cards?', hi: 'जब किसी खिलाड़ी के पास 25 पत्ते हो जाएँ, तो क्या होता है?' },
      options: [
        { en: 'They are knocked out of the round', hi: 'वह दौर से बाहर हो जाता है' },
        { en: 'They discard half', hi: 'वह आधे पत्ते फेंक देता है' },
        { en: 'They win', hi: 'वह जीत जाता है' },
        { en: 'Nothing special', hi: 'कुछ खास नहीं' },
      ],
      correct: 0,
      explanation: { en: 'That is the mercy rule: 25 or more cards and you are out.', hi: 'यही मर्सी नियम है: 25 या ज़्यादा पत्ते और आप बाहर।' },
    },
  ],
}

export const quizFor = (v: Variant): QuizQuestion[] => [...shared, ...special[v]]
