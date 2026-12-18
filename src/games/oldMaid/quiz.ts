import type { QuizQuestion } from '../../engine/types'

export const quiz: QuizQuestion[] = [
  {
    id: 'q-pair',
    question: { en: 'Which of these is a pair in Gadha Chor?', hi: 'गधा चोर में इनमें से कौन-सी जोड़ी है?' },
    options: [
      { en: '7 of Spades and 7 of Hearts', hi: 'हुकुम का सत्ता और पान का सत्ता' },
      { en: '8 of Spades and 9 of Spades', hi: 'हुकुम का अट्ठा और हुकुम का नहला' },
      { en: 'King of Hearts and Queen of Hearts', hi: 'पान का बादशाह और पान की बेगम' },
      { en: 'Any two red cards', hi: 'कोई भी दो लाल पत्ते' },
    ],
    correct: 0,
    explanation: {
      en: 'A pair is two cards of the same rank. Suit and colour do not matter, so the two 7s pair up.',
      hi: 'जोड़ी यानी एक ही अंक या चित्र वाले दो पत्ते। रंग (सूट) मायने नहीं रखता, इसलिए दोनों सत्ते जोड़ी हैं।',
    },
  },
  {
    id: 'q-removed',
    question: {
      en: 'How is the unpairable “gadha card” created?',
      hi: 'बेजोड़ “गधा पत्ता” कैसे बनता है?',
    },
    options: [
      { en: 'One card is removed face down before dealing', hi: 'बाँटने से पहले एक पत्ता उल्टा निकाल दिया जाता है' },
      { en: 'The dealer picks it and shows everyone', hi: 'डीलर उसे चुनकर सबको दिखाता है' },
      { en: 'Two Jokers are added to the deck', hi: 'गड्डी में दो जोकर जोड़े जाते हैं' },
      { en: 'The last card dealt is turned face up', hi: 'आखिरी बाँटा गया पत्ता सीधा कर दिया जाता है' },
    ],
    correct: 0,
    explanation: {
      en: 'One unseen card is set aside. Its rank is left with three cards, so one of them can never be paired.',
      hi: 'एक बिना देखा पत्ता अलग रख दिया जाता है। उस अंक के तीन पत्ते बचते हैं, इसलिए उनमें से एक की जोड़ी कभी नहीं बन सकती।',
    },
  },
  {
    id: 'q-draw',
    question: { en: 'On your turn, where do you take a card from?', hi: 'अपनी बारी में आप पत्ता कहाँ से लेते हैं?' },
    options: [
      { en: 'Blind, from the next player on your left who still has cards', hi: 'बिना देखे, बाईं ओर के उस अगले खिलाड़ी से जिसके पास पत्ते हों' },
      { en: 'From the top of the discard pile', hi: 'फेंके गए पत्तों के ढेर के ऊपर से' },
      { en: 'From any player you choose', hi: 'अपनी पसंद के किसी भी खिलाड़ी से' },
      { en: 'From the hidden card set aside', hi: 'अलग रखे छिपे हुए पत्ते से' },
    ],
    correct: 0,
    explanation: {
      en: 'You always draw one card without looking from the next player on your left who still holds cards. Safe players are skipped.',
      hi: 'आप हमेशा बाईं ओर के उस अगले खिलाड़ी से बिना देखे एक पत्ता खींचते हैं जिसके पास अभी पत्ते हों। सुरक्षित खिलाड़ियों को छोड़ दिया जाता है।',
    },
  },
  {
    id: 'q-three',
    question: { en: 'You are dealt three 5s. What do you do?', hi: 'आपको तीन पंजे मिले हैं। आप क्या करेंगे?' },
    options: [
      { en: 'Throw away two of them and keep one', hi: 'दो फेंक देंगे और एक रखेंगे' },
      { en: 'Throw away all three', hi: 'तीनों फेंक देंगे' },
      { en: 'Keep all three until the end', hi: 'आखिर तक तीनों रखेंगे' },
      { en: 'Give one to the player on your left', hi: 'एक पत्ता बाईं ओर वाले को दे देंगे' },
    ],
    correct: 0,
    explanation: {
      en: 'A pair is exactly two cards. You discard one pair and keep the third 5 — it may find a partner later.',
      hi: 'जोड़ी में ठीक दो पत्ते होते हैं। आप एक जोड़ी फेंकते हैं और तीसरा पंजा रखते हैं — आगे उसका साथी मिल सकता है।',
    },
  },
  {
    id: 'q-safe',
    question: {
      en: 'Kabir’s last card is drawn by Tara. What happens to Kabir?',
      hi: 'कबीर का आखिरी पत्ता तारा ने खींच लिया। अब कबीर का क्या होगा?',
    },
    options: [
      { en: 'Kabir is safe and is out of the round', hi: 'कबीर सुरक्षित है और दौर से बाहर है' },
      { en: 'Kabir must draw a new card from the discard pile', hi: 'कबीर को ढेर से नया पत्ता लेना होगा' },
      { en: 'Kabir loses the game', hi: 'कबीर खेल हार जाता है' },
      { en: 'Kabir takes the hidden card', hi: 'कबीर छिपा हुआ पत्ता ले लेता है' },
    ],
    correct: 0,
    explanation: {
      en: 'An empty hand means you are safe — whether you emptied it yourself or someone else took your last card.',
      hi: 'खाली हाथ का मतलब है आप सुरक्षित हैं — चाहे आपने खुद हाथ खाली किया हो या किसी और ने आपका आखिरी पत्ता खींच लिया हो।',
    },
  },
  {
    id: 'q-draw-game',
    question: { en: 'Can a game of Gadha Chor end in a draw?', hi: 'क्या गधा चोर का खेल बराबरी पर खत्म हो सकता है?' },
    options: [
      { en: 'No — exactly one card is always left unpaired', hi: 'नहीं — हमेशा ठीक एक पत्ता बेजोड़ बचता है' },
      { en: 'Yes, if two players run out at the same time', hi: 'हाँ, अगर दो खिलाड़ी एक साथ खत्म करें' },
      { en: 'Yes, if the deck was not shuffled', hi: 'हाँ, अगर पत्ते फेंटे न गए हों' },
      { en: 'Only with three players', hi: 'सिर्फ़ तीन खिलाड़ियों के साथ' },
    ],
    correct: 0,
    explanation: {
      en: 'With 51 cards in play (an odd number), every rank pairs off except one card. So there is always exactly one gadha.',
      hi: 'खेल में 51 पत्ते (विषम संख्या) होने से एक पत्ते को छोड़कर सबकी जोड़ियाँ बन जाती हैं। इसलिए हमेशा ठीक एक गधा होता है।',
    },
  },
  {
    id: 'q-tip',
    question: {
      en: 'Which habit helps you hide the gadha card?',
      hi: 'कौन-सी आदत गधा पत्ता छिपाने में मदद करती है?',
    },
    options: [
      { en: 'Rearranging your hand after every draw', hi: 'हर बार पत्ता खींचने के बाद पत्तों का क्रम बदलना' },
      { en: 'Always placing new cards at the end', hi: 'नया पत्ता हमेशा आखिर में रखना' },
      { en: 'Holding the gadha card tighter than the rest', hi: 'गधा पत्ते को बाकियों से कसकर पकड़ना' },
      { en: 'Telling others which cards you need', hi: 'दूसरों को बताना कि आपको कौन-से पत्ते चाहिए' },
    ],
    correct: 0,
    explanation: {
      en: 'Mixing your cards after each draw means nobody can follow where a particular card went.',
      hi: 'हर बार पत्ता खींचने के बाद पत्ते मिलाने से कोई नहीं जान पाता कि कोई खास पत्ता कहाँ गया।',
    },
  },
]
