import type { QuizQuestion } from '../../engine/types'

export const quiz: QuizQuestion[] = [
  {
    id: 'q-seq',
    question: { en: 'What makes a sequence?', hi: 'सीक्वेंस कैसे बनता है?' },
    options: [
      { en: 'Five of your chips in a straight line', hi: 'आपकी पाँच चिप्स एक सीधी लाइन में' },
      { en: 'Four chips in a square', hi: 'चौकोर में चार चिप्स' },
      { en: 'Five cards of one suit', hi: 'एक रंग के पाँच पत्ते' },
      { en: 'Any five chips on the board', hi: 'बोर्ड पर कोई भी पाँच चिप्स' },
    ],
    correct: 0,
    explanation: { en: 'Across, down or diagonally — and a free corner counts as one of them.', hi: 'आड़ी, खड़ी या तिरछी — और फ़्री कोना भी एक गिना जाता है।' },
  },
  {
    id: 'q-two-eyed',
    question: { en: 'What does a two-eyed Jack do?', hi: 'दो आँखों वाला गुलाम क्या करता है?' },
    options: [
      { en: 'Places a chip on any empty space', hi: 'किसी भी खाली खाने पर चिप रखता है' },
      { en: 'Removes an opponent’s chip', hi: 'विरोधी की चिप हटाता है' },
      { en: 'Skips the next player', hi: 'अगले खिलाड़ी की बारी छुड़ाता है' },
      { en: 'Nothing — it is a dead card', hi: 'कुछ नहीं — बेकार पत्ता है' },
    ],
    correct: 0,
    explanation: { en: 'Two-eyed Jacks (Diamonds and Clubs) are wild.', hi: 'दो आँखों वाले गुलाम (ईंट और चिड़ी) वाइल्ड हैं।' },
  },
  {
    id: 'q-one-eyed',
    question: { en: 'Which chip can a one-eyed Jack NOT remove?', hi: 'एक आँख वाला गुलाम कौन-सी चिप नहीं हटा सकता?' },
    options: [
      { en: 'A chip in a finished sequence', hi: 'पूरे हुए सीक्वेंस की चिप' },
      { en: 'An opponent’s single chip', hi: 'विरोधी की अकेली चिप' },
      { en: 'A chip in an opponent’s line of four', hi: 'विरोधी की चार वाली लाइन की चिप' },
      { en: 'Any opponent chip next to a corner', hi: 'कोने के पास वाली विरोधी चिप' },
    ],
    correct: 0,
    explanation: { en: 'Chips in a completed sequence are locked for the rest of the game.', hi: 'पूरे सीक्वेंस की चिप्स बाकी पूरे खेल के लिए पक्की हो जाती हैं।' },
  },
  {
    id: 'q-dead',
    question: { en: 'Both spaces for a card in your hand are covered. What can you do?', hi: 'आपके एक पत्ते के दोनों खाने भरे हैं। आप क्या कर सकते हैं?' },
    options: [
      { en: 'Discard it as a dead card and draw a new one', hi: 'उसे बेकार पत्ता बताकर फेंकिए और नया खींचिए' },
      { en: 'Put your chip on top of another chip', hi: 'दूसरी चिप के ऊपर अपनी चिप रखिए' },
      { en: 'Nothing — keep it forever', hi: 'कुछ नहीं — हमेशा रखे रहिए' },
      { en: 'Use it as a wild card', hi: 'उसे वाइल्ड की तरह चलिए' },
    ],
    correct: 0,
    explanation: { en: 'Once per turn you may swap a dead card before playing.', hi: 'हर बारी में एक बार चलने से पहले बेकार पत्ता बदल सकते हैं।' },
  },
  {
    id: 'q-corner',
    question: { en: 'Who can use the four corner spaces?', hi: 'चारों कोने कौन इस्तेमाल कर सकता है?' },
    options: [
      { en: 'Everyone — they count for every player', hi: 'हर कोई — वे सबके लिए गिने जाते हैं' },
      { en: 'Only the first player to cover them', hi: 'सिर्फ़ जो पहले उन पर चिप रखे' },
      { en: 'Nobody', hi: 'कोई नहीं' },
      { en: 'Only with a Jack', hi: 'सिर्फ़ गुलाम से' },
    ],
    correct: 0,
    explanation: { en: 'Corners are free spaces that count as yours in any line.', hi: 'कोने फ़्री खाने हैं, जो किसी भी लाइन में आपके गिने जाते हैं।' },
  },
]
