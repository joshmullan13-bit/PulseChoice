// Twist questions for the daily ten: three of the ten each day (questions 3, 6 and 9) are a twist round
// instead of plain general knowledge. [round, tier, question, right answer, wrong, wrong, wrong]
// The same list builds supabase/11_daily.sql (tools/export_twists_sql.js), so online and offline match.
(function (root) {
  const T = [
    // Emoji riddles
    ['Emoji Riddle', 0, 'Which film is this? 🦁👑', 'The Lion King', 'Madagascar', 'The Jungle Book', 'Tarzan'],
    ['Emoji Riddle', 0, 'Which film is this? 🧊🚢💔', 'Titanic', 'Frozen', 'Jaws', 'Poseidon'],
    ['Emoji Riddle', 0, 'Which film is this? 🕷️🧑', 'Spider-Man', 'Ant-Man', 'Batman', 'Iron Man'],
    ['Emoji Riddle', 0, 'Which film is this? 🦖🌴🚙', 'Jurassic Park', 'King Kong', 'Avatar', 'Godzilla'],
    ['Emoji Riddle', 1, 'Which film is this? 👻👻🚫', 'Ghostbusters', 'Casper', 'Beetlejuice', 'The Sixth Sense'],
    ['Emoji Riddle', 1, 'Which film is this? 🧙‍♂️💍🌋', 'The Lord of the Rings', 'Narnia', 'Willow', 'Stardust'],
    ['Emoji Riddle', 0, 'Which film is this? 🐠🔍', 'Finding Nemo', 'Shark Tale', 'The Little Mermaid', 'Moana'],
    ['Emoji Riddle', 1, 'Which film is this? 🤖❤️🌱', 'WALL-E', 'Big Hero 6', 'Robots', 'The Iron Giant'],
    ['Emoji Riddle', 0, 'Which film is this? 🏠🎈👴', 'Up', 'Home Alone', 'Coco', 'Ratatouille'],
    ['Emoji Riddle', 0, 'Which film is this? 🐀👨‍🍳', 'Ratatouille', 'Stuart Little', 'Chef', 'Flushed Away'],
    ['Emoji Riddle', 0, 'Which film is this? 🦈🏖️🚤', 'Jaws', 'Deep Blue Sea', 'Finding Dory', 'Moana'],
    ['Emoji Riddle', 1, 'Which film is this? 👽🚲🌕', 'E.T.', 'Alien', 'Men in Black', 'Independence Day'],
    ['Emoji Riddle', 0, 'Which story is this? 🍫🏭🎫', 'Charlie and the Chocolate Factory', 'Matilda', 'The BFG', 'James and the Giant Peach'],
    ['Emoji Riddle', 1, 'Which film is this? 🦇🃏🌃', 'The Dark Knight', 'Man of Steel', 'Venom', 'Logan'],
    ['Emoji Riddle', 0, 'Which film is this? 👸❄️⛄', 'Frozen', 'Snow White', 'Cinderella', 'Tangled'],
    ['Emoji Riddle', 0, 'Which film is this? 🐼🥋', 'Kung Fu Panda', 'Mulan', 'The Karate Kid', 'Big Hero 6'],
    ['Emoji Riddle', 0, 'Which film is this? 🚀🤠🧸', 'Toy Story', 'Space Jam', 'Cars', 'Monsters, Inc.'],
    ['Emoji Riddle', 1, 'Which film is this? 🧠😢😡😀', 'Inside Out', 'Soul', 'Coco', 'Encanto'],
    ['Emoji Riddle', 1, 'Which film is this? 💀🎸🌼', 'Coco', 'Luca', 'Turning Red', 'Elemental'],
    ['Emoji Riddle', 1, 'Which film is this? 🦍🏙️✈️', 'King Kong', 'Jurassic World', 'Cloverfield', 'Pacific Rim'],
    ['Emoji Riddle', 1, 'Which book is this? 🧛🏰🦇', 'Dracula', 'Frankenstein', 'Carmilla', 'The Vampire Diaries'],
    ['Emoji Riddle', 1, 'Which book is this? ⚓🐋🦵', 'Moby-Dick', 'Treasure Island', 'Robinson Crusoe', 'Twenty Thousand Leagues Under the Sea'],
    ['Emoji Riddle', 1, 'Which book is this? 🐷🕷️🕸️', "Charlotte's Web", 'Babe', 'Animal Farm', 'Peppa Pig'],
    ['Emoji Riddle', 2, 'Which book is this? 🐷👑🚜', 'Animal Farm', "Charlotte's Web", 'Babe', 'Chicken Run'],
    ['Emoji Riddle', 0, 'Which story is this? 🔴🧥🐺👵', 'Little Red Riding Hood', 'Goldilocks', 'Hansel and Gretel', 'The Three Little Pigs'],
    ['Emoji Riddle', 0, 'Which story is this? 🎃👠🕛', 'Cinderella', 'Sleeping Beauty', 'Snow White', 'Rapunzel'],
    ['Emoji Riddle', 1, 'Which story is this? 🍎👸💤', 'Snow White', 'Sleeping Beauty', 'Cinderella', 'Rapunzel'],
    ['Emoji Riddle', 0, 'Which film is this? 🧜‍♀️🦀🎶', 'The Little Mermaid', 'Moana', 'Finding Nemo', 'Splash'],
    ['Emoji Riddle', 0, 'Which film is this? 🌪️👠🦁', 'The Wizard of Oz', 'Twister', 'The Lion King', 'Alice in Wonderland'],
    ['Emoji Riddle', 0, 'Which story is this? 🐰⏰🍵🎩', 'Alice in Wonderland', 'Peter Rabbit', 'Mary Poppins', 'Watership Down'],
    ['Emoji Riddle', 1, 'Which film is this? ☂️🪁🎩', 'Mary Poppins', 'Chitty Chitty Bang Bang', 'Matilda', 'Oliver!'],
    ['Emoji Riddle', 1, 'Which book is this? 🏴‍☠️🦜🗺️💰', 'Treasure Island', 'Robinson Crusoe', 'Moby-Dick', "Gulliver's Travels"],
    ['Emoji Riddle', 1, 'Which book is this? 🦁🧙‍♀️🚪', 'The Lion, the Witch and the Wardrobe', 'The Wizard of Oz', 'The Hobbit', 'Stardust'],
    ['Emoji Riddle', 0, 'Which film is this? 🌹👹🏰', 'Beauty and the Beast', 'The Phantom of the Opera', 'The Hunchback of Notre Dame', 'Tangled'],
    ['Emoji Riddle', 0, 'Which film is this? 💚👹🫏', 'Shrek', 'Monsters, Inc.', 'The Grinch', 'Hulk'],
    ['Emoji Riddle', 2, 'Which film is this? 🕺🪩🌃', 'Saturday Night Fever', 'Footloose', 'Grease', 'Dirty Dancing'],
    ['Emoji Riddle', 1, 'Which film is this? 🚗⚡🕰️', 'Back to the Future', 'Cars', 'The Terminator', 'Interstellar'],
    ['Emoji Riddle', 0, 'Which saying is this? 🌧️🐱🐶', "It's raining cats and dogs", 'Let sleeping dogs lie', 'Cat got your tongue', 'Every dog has its day'],
    ['Emoji Riddle', 0, 'Which saying is this? 🍰👌', 'A piece of cake', 'Icing on the cake', 'Have your cake and eat it', 'Selling like hot cakes'],
    ['Emoji Riddle', 0, 'Which saying is this? 🐘🛋️', 'The elephant in the room', 'A white elephant', 'A bull in a china shop', 'Elephants never forget'],
    ['Emoji Riddle', 0, 'Which saying is this? 🧊🔨', 'Break the ice', 'Tip of the iceberg', 'Cold feet', 'On thin ice'],
    ['Emoji Riddle', 0, 'Which saying is this? 🐦🐦🪨', 'Kill two birds with one stone', 'A bird in the hand', 'The early bird catches the worm', 'Birds of a feather'],
    ['Emoji Riddle', 0, 'Which saying is this? ⏰💰', 'Time is money', 'Money talks', 'Time flies', 'Pay the price'],
    ['Emoji Riddle', 1, 'Which saying is this? 🐱👜', 'Let the cat out of the bag', 'Curiosity killed the cat', "The cat's pyjamas", 'Fat cat'],
    ['Emoji Riddle', 1, 'Which saying is this? 🍎👁️', 'The apple of my eye', 'A bad apple', 'Apples and oranges', 'An apple a day'],
    ['Emoji Riddle', 1, 'Which saying is this? 🌙1️⃣🔵', 'Once in a blue moon', 'Over the moon', 'Blue-sky thinking', 'Feeling blue'],
    ['Emoji Riddle', 1, 'Which saying is this? 🦶🚪', 'A foot in the door', 'Cold feet', 'Shut the door on', 'Put your foot down'],
    // Odd one out
    ['Odd One Out', 1, 'Odd one out: which of these is not a planet?', 'Pluto', 'Mercury', 'Venus', 'Mars'],
    ['Odd One Out', 0, 'Odd one out: which of these is not a capital city?', 'Sydney', 'Paris', 'Rome', 'Madrid'],
    ['Odd One Out', 0, 'Odd one out: which of these is not a string instrument?', 'Flute', 'Violin', 'Cello', 'Viola'],
    ['Odd One Out', 1, 'Odd one out: which of these is not a mammal?', 'Shark', 'Dolphin', 'Whale', 'Seal'],
    ['Odd One Out', 2, 'Odd one out: which of these is not botanically a fruit?', 'Carrot', 'Tomato', 'Cucumber', 'Pepper'],
    ['Odd One Out', 1, 'Odd one out: which of these is not a noble gas?', 'Oxygen', 'Neon', 'Helium', 'Argon'],
    ['Odd One Out', 2, 'Odd one out: which of these is not a mineral gemstone?', 'Pearl', 'Ruby', 'Emerald', 'Sapphire'],
    ['Odd One Out', 1, 'Odd one out: which of these is not in the European Union?', 'Norway', 'Spain', 'Italy', 'Greece'],
    ['Odd One Out', 0, 'Odd one out: which of these is not a bird?', 'Bat', 'Eagle', 'Ostrich', 'Sparrow'],
    ['Odd One Out', 0, 'Odd one out: which of these is not a flat shape?', 'Cube', 'Triangle', 'Square', 'Hexagon'],
    ['Odd One Out', 1, 'Odd one out: which of these is not a Teenage Mutant Ninja Turtle?', 'Picasso', 'Leonardo', 'Raphael', 'Michelangelo'],
    ['Odd One Out', 0, 'Odd one out: which of these is not a chemical element?', 'Water', 'Hydrogen', 'Gold', 'Iron'],
    ['Odd One Out', 1, 'Odd one out: which of these is not a team sport?', 'Tennis', 'Football', 'Rugby', 'Cricket'],
    ['Odd One Out', 1, 'Odd one out: which of these is not a marsupial?', 'Panda', 'Kangaroo', 'Koala', 'Wombat'],
    ['Odd One Out', 1, 'Odd one out: which of these is not a gas giant?', 'Mars', 'Jupiter', 'Saturn', 'Neptune'],
    ['Odd One Out', 1, 'Odd one out: which of these is not a prime number?', '9', '2', '3', '7'],
    ['Odd One Out', 0, 'Odd one out: which of these is not a river?', 'Sahara', 'Nile', 'Amazon', 'Danube'],
    ['Odd One Out', 1, 'Odd one out: which of these is not a currency?', 'Nasdaq', 'Euro', 'Dollar', 'Yen'],
    ['Odd One Out', 0, 'Odd one out: which of these is not a tree?', 'Fern', 'Oak', 'Pine', 'Maple'],
    ['Odd One Out', 1, 'Odd one out: which of these mountains is not in Asia?', 'Ben Nevis', 'Everest', 'K2', 'Annapurna'],
    ['Odd One Out', 0, 'Odd one out: which of these was not a writer?', 'Mozart', 'Shakespeare', 'Dickens', 'Austen'],
    ['Odd One Out', 1, 'Odd one out: which of these is not a big cat?', 'Hyena', 'Lion', 'Tiger', 'Leopard'],
    ['Odd One Out', 1, 'Odd one out: which of these birds can fly?', 'Eagle', 'Penguin', 'Ostrich', 'Emu'],
    ['Odd One Out', 0, 'Odd one out: which of these is not a planet?', 'The Moon', 'Earth', 'Mars', 'Venus'],
    // Which came first
    ['Which Came First', 1, 'Which came first?', 'The telephone', 'The television', 'The radio', 'The internet'],
    ['Which Came First', 2, 'Which launched first?', 'Facebook', 'YouTube', 'The iPhone', 'Instagram'],
    ['Which Came First', 2, 'Which happened first?', 'The sinking of the Titanic', 'The start of World War I', 'The first Moon landing', 'The fall of the Berlin Wall'],
    ['Which Came First', 1, 'Which was invented first?', 'The printing press', 'The telescope', 'The steam engine', 'The electric light bulb'],
    ['Which Came First', 2, 'Which was released first?', 'Jaws', 'Star Wars', 'E.T.', 'Jurassic Park'],
    ['Which Came First', 2, 'Which company was founded first?', 'Microsoft', 'Apple', 'Amazon', 'Google'],
    ['Which Came First', 2, 'Which came first?', 'Email', 'The first mobile phone call', 'The World Wide Web', 'The first text message'],
    ['Which Came First', 2, 'Which came first?', 'The smallpox vaccine', 'X-rays', 'Penicillin', 'The structure of DNA'],
    ['Which Came First', 2, 'Which was painted first?', 'The Last Supper', 'The Mona Lisa', 'The Sistine Chapel ceiling', 'The Starry Night'],
    ['Which Came First', 2, 'Which was released first?', 'The PlayStation', 'Toy Story', 'Pokémon Red and Green', "Harry Potter and the Philosopher's Stone"],
    ['Which Came First', 1, 'Which drink came first?', 'Coca-Cola', 'Pepsi', 'Fanta', 'Sprite'],
    ['Which Came First', 1, 'Which came first?', 'The steam locomotive', 'The bicycle', 'The petrol car', 'The aeroplane'],
    ['Which Came First', 2, 'Which was first held?', 'Wimbledon', 'The modern Olympic Games', 'The Tour de France', 'The FIFA World Cup'],
    // Closest guess
    ['Closest Guess', 1, 'How many bones are in the adult human body?', '206', '106', '306', '412'],
    ['Closest Guess', 0, 'How many keys are on a standard piano?', '88', '64', '76', '96'],
    ['Closest Guess', 1, 'Roughly how tall is the Eiffel Tower?', '330 m', '150 m', '500 m', '1,000 m'],
    ['Closest Guess', 2, 'How many countries are members of the United Nations?', '193', '150', '211', '177'],
    ['Closest Guess', 1, 'How many minutes are there in a day?', '1,440', '1,000', '2,400', '3,600'],
    ['Closest Guess', 1, 'How long does sunlight take to reach Earth?', 'About 8 minutes', 'About 8 seconds', 'About 8 hours', 'About 1 second'],
    ['Closest Guess', 1, 'At what temperature does water boil, in Fahrenheit?', '212°F', '100°F', '180°F', '250°F'],
    ['Closest Guess', 1, 'How many hearts does an octopus have?', '3', '1', '2', '8'],
    ['Closest Guess', 0, 'How many squares are on a chessboard?', '64', '32', '81', '100'],
    ['Closest Guess', 1, 'How many players does a rugby union team have on the pitch?', '15', '11', '13', '9'],
    ['Closest Guess', 0, 'How many strings does a standard guitar have?', '6', '4', '5', '8'],
    ['Closest Guess', 1, 'Roughly how many people live on Earth?', 'About 8 billion', 'About 5 billion', 'About 12 billion', 'About 3 billion'],
    ['Closest Guess', 1, 'How long is a marathon?', 'About 42 km', 'About 26 km', 'About 50 km', 'About 35 km'],
    ['Closest Guess', 1, 'How many teeth does an adult usually have?', '32', '28', '36', '42'],
    // Who said it
    ['Who Said It', 0, "Who said: 'I have a dream'?", 'Martin Luther King Jr.', 'Nelson Mandela', 'Malcolm X', 'Barack Obama'],
    ['Who Said It', 0, "Who said: 'One small step for man, one giant leap for mankind'?", 'Neil Armstrong', 'Buzz Aldrin', 'Yuri Gagarin', 'John F. Kennedy'],
    ['Who Said It', 1, "Who said: 'We shall fight on the beaches'?", 'Winston Churchill', 'Franklin D. Roosevelt', 'Charles de Gaulle', 'Margaret Thatcher'],
    ['Who Said It', 1, "Who said: 'Float like a butterfly, sting like a bee'?", 'Muhammad Ali', 'Mike Tyson', 'Bruce Lee', 'Joe Frazier'],
    ['Who Said It', 1, "Who said: 'I think, therefore I am'?", 'René Descartes', 'Socrates', 'Plato', 'Immanuel Kant'],
    ['Who Said It', 1, "Who said: 'Veni, vidi, vici' (I came, I saw, I conquered)?", 'Julius Caesar', 'Alexander the Great', 'Napoleon', 'Augustus'],
    ['Who Said It', 0, "Which Shakespeare character says: 'To be, or not to be'?", 'Hamlet', 'Macbeth', 'King Lear', 'Othello'],
    ['Who Said It', 2, "Who said: 'The lady's not for turning'?", 'Margaret Thatcher', 'Theresa May', 'Queen Elizabeth II', 'Angela Merkel'],
    ['Who Said It', 1, "Who said: 'Ask not what your country can do for you'?", 'John F. Kennedy', 'Abraham Lincoln', 'Ronald Reagan', 'Franklin D. Roosevelt'],
    ['Who Said It', 0, "Whose famous equation is E = mc²?", 'Albert Einstein', 'Isaac Newton', 'Stephen Hawking', 'Niels Bohr'],
    ['Who Said It', 1, "'Let them eat cake' is famously (but probably wrongly) said to be whose words?", 'Marie Antoinette', 'Catherine the Great', 'Queen Victoria', 'Cleopatra'],
    ['Who Said It', 2, "Who said: 'Mr. Gorbachev, tear down this wall!'?", 'Ronald Reagan', 'John F. Kennedy', 'Margaret Thatcher', 'Bill Clinton'],
    ['Who Said It', 0, "Which film series gave us: 'May the Force be with you'?", 'Star Wars', 'Star Trek', 'Dune', 'Avatar'],
  ];
  const FIRST_DAY = 2; // days 0 and 1 were played before twists existed
  const SLOTS = [2, 5, 8];
  // A fixed shuffle so the order doesn't change when twists are added to the end.
  function order() {
    let s = 4242;
    const r = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const a = T.map((_, i) => i);
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const ORDER = order();
  // The twist for a day's slot, or null. Returns a question row: [round, tier, 1, question, right, wrong, wrong, wrong].
  function twistFor(day, slot) {
    const k = SLOTS.indexOf(slot);
    if (day < FIRST_DAY || k < 0) return null;
    const t = T[ORDER[(day * 3 + k) % T.length]];
    return [t[0], t[1], 1, t[2], t[3], t[4], t[5], t[6]];
  }
  // The golden question (worth triple): one of questions 2 to 9, from day 2 on.
  const goldenSlot = (day) => (day < FIRST_DAY ? -1 : 1 + ((day * 5) % 8));
  root.TF_TWISTS = { list: T, twistFor, goldenSlot, SLOTS, FIRST_DAY };
})(typeof window !== 'undefined' ? window : globalThis);
