// ⭐ This is the file to change together! Everything a game designer
// decides lives here: the levels and their words, the colours and the messages.
//
// Every word works on every keyboard (there's a test that checks), so stick to
// letters, numbers and these: space . , ! ? ' " ( ) - + = & @ # % $ * : ; /
// Not ^ ` ~ because on some keyboards those need two presses.

export const config = {
  title: 'Super Typer',

  // Each level is a list of things to type. One is picked at random each go.
  levels: [
    {
      name: 'Home row',
      icon: '🏠',
      about: 'Words from the middle row, where your fingers rest',
      items: ['dad', 'sad', 'had', 'add', 'all', 'ask', 'gas', 'fall', 'hall', 'half', 'flag', 'glass', 'flash', 'dash', 'salad', 'shall', 'a lad', 'a sad dad'],
    },
    {
      name: 'Little words',
      icon: '🐱',
      about: 'Short words for warming up',
      items: ['cat', 'dog', 'sun', 'fish', 'frog', 'star', 'moon', 'cake', 'bus', 'hat', 'pig', 'cow', 'duck', 'egg', 'jam', 'box', 'tree', 'book', 'ball', 'bird', 'kite', 'ship', 'milk', 'rain', 'snow', 'bear', 'lion', 'sock', 'zoo', 'owl', 'fox'],
    },
    {
      name: 'Big words',
      icon: '🦕',
      about: 'Long words to stretch your fingers',
      items: ['rainbow', 'dinosaur', 'elephant', 'butterfly', 'rocket', 'penguin', 'unicorn', 'giraffe', 'octopus', 'sandwich', 'umbrella', 'birthday', 'treasure', 'dragon', 'pancake', 'volcano', 'kangaroo', 'crocodile', 'banana', 'spaghetti'],
    },
    {
      name: 'Little phrases',
      icon: '🚌',
      about: 'A few words, with spaces in between',
      items: ['a red bus', 'the big dog', 'jump up high', 'a cup of tea', 'hop like a frog', 'the sun is hot', 'a fish can swim', 'look at the moon', 'my blue kite', 'a sleepy cat', 'pink ice cream', 'the cow says moo'],
    },
    {
      name: 'Sentences',
      icon: '📖',
      about: 'Capital letters, full stops and questions',
      items: ['The cat sat on the mat.', 'I like to eat cake!', 'Can a pig fly?', 'We went to the park.', 'Look at that rainbow!', 'My dog is called Max.', 'Do you like pizza?', 'The frog jumped into the pond.', 'It is my birthday today!', 'Where is my other sock?'],
    },
    {
      name: 'Numbers',
      icon: '🔢',
      about: 'Numbers, commas and more',
      items: ['I am 7 years old.', '3 blue fish', '10 green bottles', '1, 2, 3, go!', 'There are 12 eggs.', 'Count to 20.', 'A spider has 8 legs.', 'It is 25 degrees.', 'My house is number 42.', 'We need 4 cups and 2 bowls.'],
    },
    {
      name: 'Symbols',
      icon: '🔣',
      about: 'Tricky keys that need Shift',
      items: ['2 + 2 = 4', 'Fish & chips', '100% fun!', '#rainbow', 'Wow!!!', '(shh, a secret)', "It's my turn.", '"Hello!" said Bob.', '5 - 3 = 2', 'Cats @ home', '10 * 2 = 20', 'yes/no?', 'Cost: $5', 'Ready; steady; go!'],
    },
  ],

  // Colours for the letters you type. 'rainbow' gives every letter the next colour.
  inks: [
    { name: 'Rainbow', color: 'rainbow' },
    { name: 'Red', color: '#e8413c' },
    { name: 'Orange', color: '#f28c28' },
    { name: 'Green', color: '#2fa84f' },
    { name: 'Blue', color: '#2f7fe0' },
    { name: 'Purple', color: '#8a4fd8' },
    { name: 'Pink', color: '#e0489a' },
  ],
  defaultInk: 'rainbow',
  rainbow: ['#e8413c', '#f28c28', '#e5b800', '#2fa84f', '#2f7fe0', '#8a4fd8'],

  // Pop the keyboard hint up by itself after this many wrong presses in a row (0 to never).
  autoHintAfter: 3,

  // A soft colour for each finger on the hint keyboard.
  fingers: {
    L5: '#ffc4c4', L4: '#ffdcb0', L3: '#fff2a8', L2: '#c9f0c0',
    R2: '#bfe6ff', R3: '#d4ccff', R4: '#f6c8f0', R5: '#ffd0e0',
    thumb: '#e6e6e6',
  },
  fingerNames: {
    L5: 'left little finger', L4: 'left ring finger', L3: 'left middle finger', L2: 'left pointer finger',
    R2: 'right pointer finger', R3: 'right middle finger', R4: 'right ring finger', R5: 'right little finger',
    thumb: 'thumb',
  },

  messages: {
    start: 'Type the words, letter by letter!',
    done: ['🎉 Brilliant!', '🌟 Super typing!', '🚀 Amazing!', '🦄 Fantastic!', '🎈 Well done!'],
    perfect: 'No mistakes at all! ⭐⭐⭐',
    fewMistakes: '⭐⭐ Only a few oops!',
    mistakes: '⭐ You did it!',
    capsLock: '⚠️ Caps Lock is on, so letters come out as CAPITALS',
    noKey: "I can't find that key on this keyboard. Try picking your keyboard below.",
  },
};
