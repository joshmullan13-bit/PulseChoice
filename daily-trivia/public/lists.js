// Answer lists for Rare Answers and List Rush. Each answer is [name, ...other accepted spellings].
// Lists are roughly ordered from the answers most people give to the rarer ones; that order is the
// starting guess for how rare an answer is, before real players' answers are counted.
window.TF_LISTS = [
  { id: 'planets', one: 'a planet in our solar system', many: 'planets in our solar system', answers: [
    ['Mars'], ['Earth'], ['Jupiter'], ['Saturn'], ['Venus'], ['Mercury'], ['Neptune'], ['Uranus']] },
  { id: 'continents', one: 'a continent', many: 'continents', answers: [
    ['Africa'], ['Europe'], ['Asia'], ['North America'], ['South America'], ['Australia', 'Oceania', 'Australasia'], ['Antarctica']] },
  { id: 'oceans', one: 'an ocean', many: "of the world's oceans", answers: [
    ['Pacific'], ['Atlantic'], ['Indian'], ['Arctic'], ['Southern', 'Antarctic']] },
  { id: 'rainbow', one: 'a colour of the rainbow', many: 'colours of the rainbow', answers: [
    ['Red'], ['Blue'], ['Green'], ['Yellow'], ['Orange'], ['Violet', 'Purple'], ['Indigo']] },
  { id: 'zodiac', one: 'a sign of the zodiac', many: 'signs of the zodiac', answers: [
    ['Leo'], ['Scorpio'], ['Aries'], ['Gemini'], ['Cancer'], ['Virgo'], ['Libra'], ['Taurus'], ['Pisces'], ['Capricorn'], ['Aquarius'], ['Sagittarius']] },
  { id: 'chess', one: 'a chess piece', many: 'chess pieces', answers: [
    ['King'], ['Queen'], ['Knight', 'Horse'], ['Pawn'], ['Bishop'], ['Rook', 'Castle']] },
  { id: 'months31', one: 'a month with 31 days', many: 'months with 31 days', answers: [
    ['January'], ['December'], ['July'], ['March'], ['August'], ['May'], ['October']] },
  { id: 'noble', one: 'a noble gas', many: 'noble gases', answers: [
    ['Helium'], ['Neon'], ['Argon'], ['Krypton'], ['Xenon'], ['Radon'], ['Oganesson']] },
  { id: 'germanyborders', one: 'a country that borders Germany', many: 'countries that border Germany', answers: [
    ['France'], ['Poland'], ['Austria'], ['Switzerland'], ['Netherlands', 'Holland', 'The Netherlands'], ['Belgium'], ['Denmark'], ['Czechia', 'Czech Republic'], ['Luxembourg']] },
  { id: 'samerica', one: 'a country in South America', many: 'countries in South America', answers: [
    ['Brazil'], ['Argentina'], ['Chile'], ['Peru'], ['Colombia'], ['Venezuela'], ['Ecuador'], ['Bolivia'], ['Uruguay'], ['Paraguay'], ['Guyana'], ['Suriname']] },
  { id: 'eu', one: 'a country in the European Union', many: 'EU member countries', answers: [
    ['France'], ['Germany'], ['Spain'], ['Italy'], ['Ireland'], ['Portugal'], ['Netherlands', 'Holland', 'The Netherlands'], ['Belgium'], ['Greece'], ['Austria'], ['Sweden'], ['Poland'], ['Denmark'], ['Finland'],
    ['Czechia', 'Czech Republic'], ['Hungary'], ['Croatia'], ['Romania'], ['Bulgaria'], ['Slovakia'], ['Slovenia'], ['Luxembourg'], ['Malta'], ['Cyprus'], ['Estonia'], ['Latvia'], ['Lithuania']] },
  { id: 'irishcounties', one: 'a county in Ireland', many: 'counties on the island of Ireland', answers: [
    ['Dublin'], ['Cork'], ['Galway'], ['Kerry'], ['Limerick'], ['Antrim'], ['Mayo'], ['Donegal'], ['Wexford'], ['Waterford'], ['Kildare'], ['Meath'], ['Wicklow'], ['Clare'],
    ['Tipperary'], ['Kilkenny'], ['Down'], ['Sligo'], ['Louth'], ['Armagh'], ['Tyrone'], ['Derry', 'Londonderry'], ['Westmeath'], ['Offaly'], ['Laois'], ['Carlow'],
    ['Cavan'], ['Monaghan'], ['Roscommon'], ['Longford'], ['Leitrim'], ['Fermanagh']] },
  { id: 'olympians', one: 'one of the twelve Olympian gods of Greek myth', many: 'Greek Olympian gods', answers: [
    ['Zeus'], ['Poseidon'], ['Athena'], ['Apollo'], ['Aphrodite'], ['Hera'], ['Ares'], ['Hermes'], ['Artemis'], ['Dionysus', 'Dionysos'], ['Hephaestus', 'Hephaistos'], ['Demeter'], ['Hestia']] },
  { id: 'wonders', one: 'one of the Seven Wonders of the Ancient World', many: 'Wonders of the Ancient World', answers: [
    ['Great Pyramid of Giza', 'Pyramids', 'Great Pyramid', 'Pyramid of Giza', 'Pyramids of Giza'], ['Hanging Gardens of Babylon', 'Hanging Gardens'], ['Colossus of Rhodes', 'Colossus'],
    ['Lighthouse of Alexandria', 'Pharos of Alexandria', 'Pharos', 'Lighthouse'], ['Statue of Zeus at Olympia', 'Statue of Zeus'], ['Temple of Artemis', 'Temple of Artemis at Ephesus'],
    ['Mausoleum at Halicarnassus', 'Mausoleum of Halicarnassus', 'Mausoleum']] },
  { id: 'beatles', one: 'someone who was a member of the Beatles', many: 'people who were in the Beatles', answers: [
    ['John Lennon', 'Lennon'], ['Paul McCartney', 'McCartney'], ['Ringo Starr', 'Ringo', 'Starr'], ['George Harrison', 'Harrison'], ['Pete Best'], ['Stuart Sutcliffe', 'Sutcliffe']] },
  { id: 'eucapitals', one: 'a capital city in Europe', many: 'European capital cities', answers: [
    ['London'], ['Paris'], ['Rome'], ['Berlin'], ['Madrid'], ['Dublin'], ['Lisbon'], ['Amsterdam'], ['Athens'], ['Vienna'], ['Brussels'], ['Oslo'], ['Stockholm'], ['Copenhagen'],
    ['Prague'], ['Warsaw'], ['Budapest'], ['Helsinki'], ['Moscow'], ['Bern'], ['Reykjavik'], ['Kyiv', 'Kiev'], ['Bucharest'], ['Sofia'], ['Belgrade'], ['Zagreb'],
    ['Bratislava'], ['Ljubljana'], ['Tallinn'], ['Riga'], ['Vilnius'], ['Minsk'], ['Valletta'], ['Luxembourg'], ['Monaco'], ['Vatican City', 'Vatican'], ['San Marino'],
    ['Andorra la Vella'], ['Vaduz'], ['Tirana'], ['Skopje'], ['Podgorica'], ['Sarajevo'], ['Chisinau'], ['Nicosia'], ['Pristina']] },
  { id: 'shakespeare', one: 'a play by Shakespeare', many: 'plays by Shakespeare', answers: [
    ['Romeo and Juliet'], ['Hamlet'], ['Macbeth'], ['Othello'], ['King Lear'], ["A Midsummer Night's Dream", 'Midsummer Nights Dream'], ['The Tempest', 'Tempest'], ['Twelfth Night'],
    ['Much Ado About Nothing'], ['The Merchant of Venice', 'Merchant of Venice'], ['Julius Caesar'], ['As You Like It'], ['The Taming of the Shrew', 'Taming of the Shrew'],
    ['Richard III', 'Richard the Third'], ['Henry V', 'Henry the Fifth'], ['Antony and Cleopatra'], ["The Winter's Tale", 'Winters Tale'], ['Coriolanus'], ['Titus Andronicus'],
    ['Measure for Measure'], ["All's Well That Ends Well"], ['The Comedy of Errors', 'Comedy of Errors'], ["Love's Labour's Lost", 'Loves Labours Lost'],
    ['The Two Gentlemen of Verona', 'Two Gentlemen of Verona'], ['The Merry Wives of Windsor', 'Merry Wives of Windsor'], ['Troilus and Cressida'], ['Cymbeline'], ['Pericles'],
    ['Timon of Athens'], ['Richard II', 'Richard the Second'], ['King John'], ['Henry IV', 'Henry the Fourth'], ['Henry VI', 'Henry the Sixth'], ['Henry VIII', 'Henry the Eighth'],
    ['The Two Noble Kinsmen', 'Two Noble Kinsmen']] },
  { id: 'fruit', one: 'a fruit', many: 'fruits', answers: [
    ['Apple'], ['Banana'], ['Orange'], ['Strawberry'], ['Grape'], ['Pear'], ['Mango'], ['Pineapple'], ['Peach'], ['Watermelon'], ['Cherry'], ['Lemon'], ['Kiwi', 'Kiwi fruit'], ['Raspberry'],
    ['Blueberry'], ['Plum'], ['Lime'], ['Melon'], ['Blackberry'], ['Coconut'], ['Apricot'], ['Grapefruit'], ['Pomegranate'], ['Papaya'], ['Nectarine'], ['Fig'], ['Lychee'],
    ['Passion fruit'], ['Clementine'], ['Tangerine'], ['Mandarin'], ['Avocado'], ['Guava'], ['Date'], ['Cranberry'], ['Gooseberry'], ['Dragon fruit'], ['Blackcurrant'],
    ['Redcurrant'], ['Persimmon'], ['Jackfruit'], ['Durian'], ['Star fruit', 'Starfruit', 'Carambola'], ['Kumquat'], ['Quince'], ['Damson'], ['Elderberry'], ['Mulberry']] },
  { id: 'veg', one: 'a vegetable', many: 'vegetables', answers: [
    ['Carrot'], ['Potato'], ['Broccoli'], ['Onion'], ['Pea'], ['Cabbage'], ['Cauliflower'], ['Lettuce'], ['Spinach'], ['Cucumber'], ['Pepper'], ['Sweetcorn', 'Corn'], ['Leek'],
    ['Parsnip'], ['Brussels sprout', 'Sprout'], ['Garlic'], ['Celery'], ['Courgette', 'Zucchini'], ['Aubergine', 'Eggplant'], ['Kale'], ['Asparagus'], ['Beetroot', 'Beet'],
    ['Turnip'], ['Swede', 'Rutabaga'], ['Radish'], ['Sweet potato'], ['Green bean'], ['Pumpkin'], ['Squash'], ['Mushroom'], ['Artichoke'], ['Okra'], ['Chard'], ['Rocket', 'Arugula'],
    ['Fennel'], ['Shallot'], ['Spring onion', 'Scallion'], ['Runner bean'], ['Celeriac'], ['Pak choi', 'Bok choy'], ['Yam'], ['Cassava'], ['Watercress'], ['Kohlrabi']] },
  { id: 'dogs', one: 'a breed of dog', many: 'dog breeds', answers: [
    ['Labrador', 'Labrador Retriever'], ['Golden Retriever'], ['German Shepherd', 'Alsatian'], ['Poodle'], ['Bulldog'], ['Beagle'], ['Dachshund', 'Sausage dog'], ['Pug'], ['Husky', 'Siberian Husky'],
    ['Chihuahua'], ['Rottweiler'], ['Border Collie'], ['Boxer'], ['French Bulldog', 'Frenchie'], ['Cocker Spaniel'], ['Springer Spaniel'], ['Jack Russell', 'Jack Russell Terrier'],
    ['Great Dane'], ['Dalmatian'], ['Yorkshire Terrier', 'Yorkie'], ['Shih Tzu'], ['Staffordshire Bull Terrier', 'Staffy', 'Staffie'], ['Doberman', 'Dobermann'], ['Greyhound'],
    ['Whippet'], ['Corgi'], ['Cockapoo'], ['Labradoodle'], ['Bichon Frise'], ['Pomeranian'], ['Shiba Inu'], ['Akita'], ['Samoyed'], ['Saint Bernard', 'St Bernard'], ['Newfoundland'],
    ['Bernese Mountain Dog'], ['Irish Wolfhound'], ['Irish Setter', 'Red Setter'], ['West Highland Terrier', 'Westie'], ['Scottish Terrier', 'Scottie'], ['Bloodhound'],
    ['Basset Hound'], ['Afghan Hound'], ['Maltese'], ['Weimaraner'], ['Vizsla'], ['Alaskan Malamute', 'Malamute'], ['Chow Chow'], ['Shar Pei'], ['Pit Bull'],
    ['Cavalier King Charles Spaniel', 'Cavalier'], ['Old English Sheepdog'], ['Rhodesian Ridgeback'], ['Lhasa Apso'], ['Schnauzer'], ['Papillon'], ['Rough Collie', 'Collie'],
    ['Kerry Blue Terrier'], ['Airedale', 'Airedale Terrier'], ['Bull Terrier'], ['Pointer']] },
  { id: 'cars', one: 'a car brand', many: 'car brands', answers: [
    ['Ford'], ['BMW'], ['Toyota'], ['Mercedes', 'Mercedes-Benz'], ['Audi'], ['Volkswagen', 'VW'], ['Ferrari'], ['Honda'], ['Tesla'], ['Nissan'], ['Porsche'], ['Lamborghini'],
    ['Vauxhall'], ['Kia'], ['Hyundai'], ['Peugeot'], ['Renault'], ['Fiat'], ['Volvo'], ['Mazda'], ['Mini'], ['Jaguar'], ['Land Rover', 'Range Rover'], ['Citroen'], ['Skoda'],
    ['Seat'], ['Opel'], ['Suzuki'], ['Subaru'], ['Mitsubishi'], ['Lexus'], ['Bentley'], ['Rolls-Royce'], ['Aston Martin'], ['McLaren'], ['Bugatti'], ['Maserati'], ['Alfa Romeo'],
    ['Chevrolet', 'Chevy'], ['Jeep'], ['Dodge'], ['Cadillac'], ['Dacia'], ['Lotus'], ['MG'], ['Chrysler'], ['Buick'], ['Lincoln'], ['Infiniti'], ['Genesis'], ['Cupra'],
    ['Polestar'], ['BYD'], ['Rivian'], ['Lucid'], ['Smart'], ['Saab'], ['Lancia'], ['Pagani'], ['Koenigsegg'], ['Alpine'], ['Tata'], ['Mahindra'], ['GMC']] },
  { id: 'orchestra', one: 'an instrument in a symphony orchestra', many: 'instruments in an orchestra', answers: [
    ['Violin'], ['Cello'], ['Flute'], ['Trumpet'], ['Clarinet'], ['Drums', 'Drum'], ['Piano'], ['Harp'], ['Viola'], ['Double bass', 'Bass', 'Contrabass'], ['Trombone'], ['French horn', 'Horn'],
    ['Oboe'], ['Tuba'], ['Bassoon'], ['Timpani', 'Kettle drum', 'Kettledrums'], ['Cymbals'], ['Triangle'], ['Xylophone'], ['Piccolo'], ['Glockenspiel'], ['Snare drum'], ['Bass drum'],
    ['Cor anglais', 'English horn'], ['Celesta'], ['Tambourine'], ['Gong', 'Tam-tam'], ['Contrabassoon', 'Double bassoon'], ['Bass clarinet'], ['Tubular bells'], ['Marimba'],
    ['Vibraphone'], ['Organ'], ['Harpsichord'], ['Castanets']] },
  { id: 'elements', one: 'a chemical element', many: 'chemical elements', answers: [
    ['Oxygen'], ['Hydrogen'], ['Carbon'], ['Gold'], ['Iron'], ['Silver'], ['Helium'], ['Nitrogen'], ['Copper'], ['Sodium'], ['Calcium'], ['Lead'], ['Uranium'], ['Zinc'],
    ['Aluminium', 'Aluminum'], ['Chlorine'], ['Neon'], ['Platinum'], ['Mercury'], ['Potassium'], ['Magnesium'], ['Lithium'], ['Silicon'], ['Sulfur', 'Sulphur'], ['Tin'], ['Nickel'],
    ['Titanium'], ['Plutonium'], ['Fluorine'], ['Phosphorus'], ['Iodine'], ['Argon'], ['Cobalt'], ['Radium'], ['Krypton'], ['Chromium'], ['Tungsten'], ['Boron'], ['Beryllium'],
    ['Manganese'], ['Xenon'], ['Radon'], ['Arsenic'], ['Bromine'], ['Cadmium'], ['Caesium', 'Cesium'], ['Barium'], ['Bismuth'], ['Strontium'], ['Polonium'], ['Selenium'],
    ['Antimony'], ['Palladium'], ['Iridium'], ['Osmium'], ['Gallium'], ['Germanium'], ['Indium'], ['Thallium'], ['Vanadium'], ['Scandium'], ['Zirconium'], ['Niobium'],
    ['Molybdenum'], ['Technetium'], ['Ruthenium'], ['Rhodium'], ['Tellurium'], ['Rubidium'], ['Yttrium'], ['Hafnium'], ['Tantalum'], ['Rhenium'], ['Astatine'], ['Francium'],
    ['Actinium'], ['Thorium'], ['Protactinium'], ['Neptunium'], ['Americium'], ['Curium'], ['Berkelium'], ['Californium'], ['Einsteinium'], ['Fermium'], ['Mendelevium'],
    ['Nobelium'], ['Lawrencium'], ['Rutherfordium'], ['Dubnium'], ['Seaborgium'], ['Bohrium'], ['Hassium'], ['Meitnerium'], ['Darmstadtium'], ['Roentgenium'], ['Copernicium'],
    ['Nihonium'], ['Flerovium'], ['Moscovium'], ['Livermorium'], ['Tennessine'], ['Oganesson'], ['Lanthanum'], ['Cerium'], ['Praseodymium'], ['Neodymium'], ['Promethium'],
    ['Samarium'], ['Europium'], ['Gadolinium'], ['Terbium'], ['Dysprosium'], ['Holmium'], ['Erbium'], ['Thulium'], ['Ytterbium'], ['Lutetium']] },
  { id: 'usstates', one: 'a US state', many: 'US states', answers: [
    ['California'], ['Texas'], ['Florida'], ['New York'], ['Alaska'], ['Hawaii'], ['Washington'], ['Nevada'], ['Arizona'], ['Colorado'], ['Ohio'], ['Georgia'], ['Michigan'],
    ['Illinois'], ['Oregon'], ['Utah'], ['Montana'], ['Virginia'], ['Pennsylvania'], ['New Jersey'], ['Massachusetts'], ['Tennessee'], ['Louisiana'], ['Kentucky'], ['Alabama'],
    ['North Carolina'], ['South Carolina'], ['Maine'], ['Vermont'], ['New Hampshire'], ['Connecticut'], ['Rhode Island'], ['Delaware'], ['Maryland'], ['West Virginia'],
    ['Indiana'], ['Wisconsin'], ['Minnesota'], ['Iowa'], ['Missouri'], ['Arkansas'], ['Mississippi'], ['Oklahoma'], ['Kansas'], ['Nebraska'], ['South Dakota'], ['North Dakota'],
    ['Wyoming'], ['Idaho'], ['New Mexico']] },
  { id: 'africa', one: 'a country in Africa', many: 'countries in Africa', answers: [
    ['Egypt'], ['South Africa'], ['Nigeria'], ['Kenya'], ['Morocco'], ['Ghana'], ['Ethiopia'], ['Tanzania'], ['Uganda'], ['Algeria'], ['Tunisia'], ['Libya'], ['Senegal'],
    ['Cameroon'], ['Zimbabwe'], ['Zambia'], ['Madagascar'], ['Somalia'], ['Sudan'], ['Rwanda'], ['Namibia'], ['Botswana'], ['Angola'], ['Mozambique'], ['Mali'],
    ["Ivory Coast", "Cote d'Ivoire", 'Cote dIvoire'], ['Democratic Republic of the Congo', 'DR Congo', 'DRC', 'Congo-Kinshasa'], ['Republic of the Congo', 'Congo', 'Congo-Brazzaville'],
    ['Malawi'], ['Niger'], ['Chad'], ['Sierra Leone'], ['Liberia'], ['Guinea'], ['Guinea-Bissau', 'Guinea Bissau'], ['Gambia', 'The Gambia'], ['Mauritania'], ['Burkina Faso'],
    ['Benin'], ['Togo'], ['Gabon'], ['Equatorial Guinea'], ['Central African Republic', 'CAR'], ['South Sudan'], ['Eritrea'], ['Djibouti'], ['Burundi'], ['Lesotho'],
    ['Eswatini', 'Swaziland'], ['Mauritius'], ['Seychelles'], ['Comoros'], ['Cape Verde', 'Cabo Verde'], ['Sao Tome and Principe', 'Sao Tome']] },
  { id: 'olympichosts', one: 'a city that has hosted the Summer Olympics', many: 'Summer Olympic host cities', answers: [
    ['London'], ['Paris'], ['Beijing'], ['Tokyo'], ['Sydney'], ['Los Angeles', 'LA'], ['Athens'], ['Barcelona'], ['Atlanta'], ['Rio de Janeiro', 'Rio'], ['Moscow'], ['Seoul'],
    ['Munich'], ['Montreal'], ['Berlin'], ['Rome'], ['Mexico City'], ['Melbourne'], ['Helsinki'], ['Amsterdam'], ['Stockholm'], ['Antwerp'], ['St. Louis', 'St Louis', 'Saint Louis']] },
];
