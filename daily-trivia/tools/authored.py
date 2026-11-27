"""Hand-checked fact tables. Each row becomes a question; wrong answers come from other rows of the same table.

Row format: (subject, answer, tier) where tier is 0 easy, 1 medium, 2 hard.
"""

SETS = []


def table(category, template, rows, pool=None):
    SETS.append({'cat': category, 'template': template, 'rows': rows, 'pool': pool})


# ---------------------------------------------------------------- Literature
table('Literature', 'Who wrote "{}"?', [
    ('Pride and Prejudice', 'Jane Austen', 0), ('Emma', 'Jane Austen', 1), ('Sense and Sensibility', 'Jane Austen', 1),
    ('Jane Eyre', 'Charlotte Brontë', 1), ('Wuthering Heights', 'Emily Brontë', 1),
    ('Great Expectations', 'Charles Dickens', 0), ('Oliver Twist', 'Charles Dickens', 0),
    ('A Tale of Two Cities', 'Charles Dickens', 1), ('David Copperfield', 'Charles Dickens', 1),
    ('A Christmas Carol', 'Charles Dickens', 0), ('Moby-Dick', 'Herman Melville', 1),
    ('The Adventures of Tom Sawyer', 'Mark Twain', 0), ('Adventures of Huckleberry Finn', 'Mark Twain', 1),
    ('The Great Gatsby', 'F. Scott Fitzgerald', 0), ('To Kill a Mockingbird', 'Harper Lee', 0),
    ('Animal Farm', 'George Orwell', 0), ('Brave New World', 'Aldous Huxley', 1),
    ('Fahrenheit 451', 'Ray Bradbury', 1), ('The Catcher in the Rye', 'J.D. Salinger', 1),
    ('Of Mice and Men', 'John Steinbeck', 1), ('The Grapes of Wrath', 'John Steinbeck', 1),
    ('The Old Man and the Sea', 'Ernest Hemingway', 1), ('A Farewell to Arms', 'Ernest Hemingway', 2),
    ('Lord of the Flies', 'William Golding', 1), ('The Hobbit', 'J.R.R. Tolkien', 0),
    ('The Lord of the Rings', 'J.R.R. Tolkien', 0), ('The Lion, the Witch and the Wardrobe', 'C.S. Lewis', 0),
    ("Alice's Adventures in Wonderland", 'Lewis Carroll', 0), ('Frankenstein', 'Mary Shelley', 1),
    ('Dracula', 'Bram Stoker', 1), ('The Picture of Dorian Gray', 'Oscar Wilde', 1),
    ('Crime and Punishment', 'Fyodor Dostoevsky', 1), ('The Brothers Karamazov', 'Fyodor Dostoevsky', 2),
    ('Anna Karenina', 'Leo Tolstoy', 1), ('Les Misérables', 'Victor Hugo', 1),
    ('The Hunchback of Notre-Dame', 'Victor Hugo', 1), ('The Count of Monte Cristo', 'Alexandre Dumas', 1),
    ('The Three Musketeers', 'Alexandre Dumas', 1), ('Madame Bovary', 'Gustave Flaubert', 2),
    ('The Little Prince', 'Antoine de Saint-Exupéry', 1), ('Twenty Thousand Leagues Under the Seas', 'Jules Verne', 1),
    ('Around the World in Eighty Days', 'Jules Verne', 1), ('The Time Machine', 'H.G. Wells', 1),
    ('The War of the Worlds', 'H.G. Wells', 1), ('Treasure Island', 'Robert Louis Stevenson', 1),
    ('Strange Case of Dr Jekyll and Mr Hyde', 'Robert Louis Stevenson', 1), ('Robinson Crusoe', 'Daniel Defoe', 1),
    ("Gulliver's Travels", 'Jonathan Swift', 1), ('The Jungle Book', 'Rudyard Kipling', 1),
    ('Peter Pan', 'J.M. Barrie', 1), ('Charlie and the Chocolate Factory', 'Roald Dahl', 0),
    ('Matilda', 'Roald Dahl', 0), ('The BFG', 'Roald Dahl', 0),
    ("Harry Potter and the Philosopher's Stone", 'J.K. Rowling', 0), ('The Hunger Games', 'Suzanne Collins', 0),
    ('The Da Vinci Code', 'Dan Brown', 0), ('The Shining', 'Stephen King', 0), ('Carrie', 'Stephen King', 1),
    ('Murder on the Orient Express', 'Agatha Christie', 0), ('And Then There Were None', 'Agatha Christie', 1),
    ('The Hound of the Baskervilles', 'Arthur Conan Doyle', 1), ("The Handmaid's Tale", 'Margaret Atwood', 1),
    ('Beloved', 'Toni Morrison', 2), ('The Color Purple', 'Alice Walker', 2), ('Catch-22', 'Joseph Heller', 1),
    ('Slaughterhouse-Five', 'Kurt Vonnegut', 2), ('On the Road', 'Jack Kerouac', 2), ('Lolita', 'Vladimir Nabokov', 2),
    ('The Kite Runner', 'Khaled Hosseini', 1), ('Life of Pi', 'Yann Martel', 2), ('The Alchemist', 'Paulo Coelho', 1),
    ('Things Fall Apart', 'Chinua Achebe', 2), ("Midnight's Children", 'Salman Rushdie', 2),
    ('The Road', 'Cormac McCarthy', 2), ('Gone with the Wind', 'Margaret Mitchell', 1),
    ('Little Women', 'Louisa May Alcott', 1), ("Uncle Tom's Cabin", 'Harriet Beecher Stowe', 2),
    ('The Scarlet Letter', 'Nathaniel Hawthorne', 2), ('The Call of the Wild', 'Jack London', 1),
    ('Heart of Darkness', 'Joseph Conrad', 2), ('Ulysses', 'James Joyce', 2), ('Mrs Dalloway', 'Virginia Woolf', 2),
    ('Middlemarch', 'George Eliot', 2), ("Tess of the d'Urbervilles", 'Thomas Hardy', 2),
    ('Rebecca', 'Daphne du Maurier', 2), ('The Wind in the Willows', 'Kenneth Grahame', 1),
    ('Winnie-the-Pooh', 'A.A. Milne', 0), ('The Secret Garden', 'Frances Hodgson Burnett', 1),
    ('Anne of Green Gables', 'L.M. Montgomery', 1), ('Black Beauty', 'Anna Sewell', 1),
    ("Charlotte's Web", 'E.B. White', 1), ('The Cat in the Hat', 'Dr. Seuss', 0),
    ('Where the Wild Things Are', 'Maurice Sendak', 1), ('The Very Hungry Caterpillar', 'Eric Carle', 0),
    ('A Clockwork Orange', 'Anthony Burgess', 2), ('The Bell Jar', 'Sylvia Plath', 2),
    ('The Metamorphosis', 'Franz Kafka', 1), ('The Trial', 'Franz Kafka', 2), ('The Stranger', 'Albert Camus', 2),
    ('Faust', 'Johann Wolfgang von Goethe', 2), ('The Divine Comedy', 'Dante Alighieri', 1),
    ('The Odyssey', 'Homer', 0), ('The Iliad', 'Homer', 1), ('The Canterbury Tales', 'Geoffrey Chaucer', 1),
    ('Paradise Lost', 'John Milton', 2), ('The Prince', 'Niccolò Machiavelli', 1), ('The Art of War', 'Sun Tzu', 1),
    ('On the Origin of Species', 'Charles Darwin', 0), ('A Brief History of Time', 'Stephen Hawking', 0),
    ('Leviathan', 'Thomas Hobbes', 2), ('The Republic', 'Plato', 1), ('Atlas Shrugged', 'Ayn Rand', 2),
    ('Dune', 'Frank Herbert', 1), ('I, Robot', 'Isaac Asimov', 1),
    ("The Hitchhiker's Guide to the Galaxy", 'Douglas Adams', 1),
    ('Do Androids Dream of Electric Sheep?', 'Philip K. Dick', 2), ("Ender's Game", 'Orson Scott Card', 2),
    ('The Girl with the Dragon Tattoo', 'Stieg Larsson', 1), ('Gone Girl', 'Gillian Flynn', 1),
    ('The Fault in Our Stars', 'John Green', 1), ('Twilight', 'Stephenie Meyer', 0),
    ('Diary of a Wimpy Kid', 'Jeff Kinney', 0), ('A Game of Thrones', 'George R.R. Martin', 0),
    ('The Godfather', 'Mario Puzo', 2), ('Jurassic Park', 'Michael Crichton', 1),
    ('Casino Royale', 'Ian Fleming', 1), ('Watership Down', 'Richard Adams', 2),
    ('Death of a Salesman', 'Arthur Miller', 2), ('The Crucible', 'Arthur Miller', 1),
    ('A Streetcar Named Desire', 'Tennessee Williams', 2), ('Waiting for Godot', 'Samuel Beckett', 2),
    ('The Importance of Being Earnest', 'Oscar Wilde', 1), ('Pygmalion', 'George Bernard Shaw', 2),
    ("A Doll's House", 'Henrik Ibsen', 2), ('Cyrano de Bergerac', 'Edmond Rostand', 2),
])

table('Literature', 'In which Shakespeare play does the character {} appear?', [
    ('Ophelia', 'Hamlet', 1), ('Polonius', 'Hamlet', 2), ('Desdemona', 'Othello', 1), ('Iago', 'Othello', 1),
    ('Banquo', 'Macbeth', 1), ('Lady Macbeth', 'Macbeth', 0), ('Puck', "A Midsummer Night's Dream", 1),
    ('Titania', "A Midsummer Night's Dream", 2), ('Shylock', 'The Merchant of Venice', 1),
    ('Portia', 'The Merchant of Venice', 2), ('Prospero', 'The Tempest', 1), ('Caliban', 'The Tempest', 2),
    ('Mercutio', 'Romeo and Juliet', 1), ('Tybalt', 'Romeo and Juliet', 1), ('Cordelia', 'King Lear', 2),
    ('Goneril', 'King Lear', 2), ('Beatrice and Benedick', 'Much Ado About Nothing', 2),
    ('Malvolio', 'Twelfth Night', 2), ('Petruchio', 'The Taming of the Shrew', 2),
    ('Brutus', 'Julius Caesar', 1), ('Rosalind', 'As You Like It', 2), ('Yorick', 'Hamlet', 2),
])

# ---------------------------------------------------------------- Movies
table('Movies', 'Who directed "{}"?', [
    ('Psycho', 'Alfred Hitchcock', 1), ('Vertigo', 'Alfred Hitchcock', 2), ('Citizen Kane', 'Orson Welles', 1),
    ('The Godfather', 'Francis Ford Coppola', 1), ('Apocalypse Now', 'Francis Ford Coppola', 2),
    ('Taxi Driver', 'Martin Scorsese', 1), ('Goodfellas', 'Martin Scorsese', 1), ('The Departed', 'Martin Scorsese', 1),
    ('Pulp Fiction', 'Quentin Tarantino', 0), ('Kill Bill', 'Quentin Tarantino', 1),
    ('Jurassic Park', 'Steven Spielberg', 0), ("Schindler's List", 'Steven Spielberg', 1),
    ('Raiders of the Lost Ark', 'Steven Spielberg', 1), ('Star Wars (1977)', 'George Lucas', 0),
    ('Titanic (1997)', 'James Cameron', 0), ('Avatar', 'James Cameron', 0), ('The Terminator', 'James Cameron', 1),
    ('Alien', 'Ridley Scott', 1), ('Gladiator', 'Ridley Scott', 1), ('Blade Runner', 'Ridley Scott', 2),
    ('The Dark Knight', 'Christopher Nolan', 0), ('Inception', 'Christopher Nolan', 0),
    ('Oppenheimer', 'Christopher Nolan', 0), ('Interstellar', 'Christopher Nolan', 1),
    ('The Lord of the Rings: The Fellowship of the Ring', 'Peter Jackson', 1),
    ('2001: A Space Odyssey', 'Stanley Kubrick', 1), ('The Shining (1980)', 'Stanley Kubrick', 1),
    ('Fight Club', 'David Fincher', 1), ('The Social Network', 'David Fincher', 2),
    ('Forrest Gump', 'Robert Zemeckis', 1), ('Back to the Future', 'Robert Zemeckis', 1),
    ("Pan's Labyrinth", 'Guillermo del Toro', 2), ('The Shape of Water', 'Guillermo del Toro', 2),
    ('Spirited Away', 'Hayao Miyazaki', 1), ('My Neighbor Totoro', 'Hayao Miyazaki', 1),
    ('Seven Samurai', 'Akira Kurosawa', 2), ('Parasite (2019)', 'Bong Joon-ho', 1),
    ('Lost in Translation', 'Sofia Coppola', 2), ('Get Out', 'Jordan Peele', 1), ('Barbie (2023)', 'Greta Gerwig', 0),
    ('Lady Bird', 'Greta Gerwig', 2), ('Annie Hall', 'Woody Allen', 2), ('The Grand Budapest Hotel', 'Wes Anderson', 1),
    ('Black Panther (2018)', 'Ryan Coogler', 2), ('Mad Max: Fury Road', 'George Miller', 2),
    ('Slumdog Millionaire', 'Danny Boyle', 2), ('Trainspotting', 'Danny Boyle', 2),
    ('Brokeback Mountain', 'Ang Lee', 2), ('Gravity', 'Alfonso Cuarón', 2), ('The Revenant', 'Alejandro G. Iñárritu', 2),
    ('La La Land', 'Damien Chazelle', 1), ('Whiplash', 'Damien Chazelle', 2), ('Dune (2021)', 'Denis Villeneuve', 1),
    ('Arrival', 'Denis Villeneuve', 2), ('E.T. the Extra-Terrestrial', 'Steven Spielberg', 0),
    ('Moonlight', 'Barry Jenkins', 2), ('The Silence of the Lambs', 'Jonathan Demme', 2),
    ('Casablanca', 'Michael Curtiz', 2), ('The Wizard of Oz (1939)', 'Victor Fleming', 2),
    ('Lawrence of Arabia', 'David Lean', 2), ('Some Like It Hot', 'Billy Wilder', 2),
    ('Jaws', 'Steven Spielberg', 0), ('Reservoir Dogs', 'Quentin Tarantino', 1), ('Memento', 'Christopher Nolan', 2),
    ('Toy Story', 'John Lasseter', 2), ('Edward Scissorhands', 'Tim Burton', 1), ('Beetlejuice', 'Tim Burton', 1),
    ('Lost Highway', 'David Lynch', 2), ('Do the Right Thing', 'Spike Lee', 2), ('Rocky', 'John G. Avildsen', 2),
])

# ---------------------------------------------------------------- Art
table('Art', 'Which artist created "{}"?', [
    ('The Last Supper', 'Leonardo da Vinci', 0), ('Sunflowers', 'Vincent van Gogh', 0), ('The Scream', 'Edvard Munch', 0),
    ('The Persistence of Memory', 'Salvador Dalí', 1), ('Guernica', 'Pablo Picasso', 1),
    ("Les Demoiselles d'Avignon", 'Pablo Picasso', 2), ('The Birth of Venus', 'Sandro Botticelli', 1),
    ('The Night Watch', 'Rembrandt', 1), ('The Kiss', 'Gustav Klimt', 1), ('American Gothic', 'Grant Wood', 2),
    ('Water Lilies', 'Claude Monet', 0), ('Impression, Sunrise', 'Claude Monet', 1),
    ('The Great Wave off Kanagawa', 'Katsushika Hokusai', 1), ('Las Meninas', 'Diego Velázquez', 2),
    ('The Creation of Adam', 'Michelangelo', 0), ('The School of Athens', 'Raphael', 1), ('Nighthawks', 'Edward Hopper', 2),
    ("Campbell's Soup Cans", 'Andy Warhol', 0), ('The Son of Man', 'René Magritte', 2),
    ('Liberty Leading the People', 'Eugène Delacroix', 2), ('The Third of May 1808', 'Francisco Goya', 2),
    ('A Sunday Afternoon on the Island of La Grande Jatte', 'Georges Seurat', 2), ('The Card Players', 'Paul Cézanne', 2),
    ('Luncheon of the Boating Party', 'Pierre-Auguste Renoir', 2), ('The Hay Wain', 'John Constable', 2),
    ('The Fighting Temeraire', 'J.M.W. Turner', 2), ("Whistler's Mother", 'James McNeill Whistler', 1),
    ('The Two Fridas', 'Frida Kahlo', 1), ('Composition with Red, Blue and Yellow', 'Piet Mondrian', 2),
    ('The Arnolfini Portrait', 'Jan van Eyck', 2), ('Wanderer above the Sea of Fog', 'Caspar David Friedrich', 2),
    ('Olympia (1863)', 'Édouard Manet', 2), ('Ophelia (1851–52)', 'John Everett Millais', 2),
    ('Mona Lisa', 'Leonardo da Vinci', 0), ('The Starry Night', 'Vincent van Gogh', 0),
    ('Girl with a Pearl Earring', 'Johannes Vermeer', 1), ('Marilyn Diptych', 'Andy Warhol', 1),
    ('The Dance (La Danse)', 'Henri Matisse', 2),
])

# ---------------------------------------------------------------- Geography and travel
table('Travel', 'In which country would you find {}?', [
    ('the Statue of Liberty', 'United States', 0), ('the Taj Mahal', 'India', 0), ('the Colosseum', 'Italy', 0),
    ('the Great Wall', 'China', 0), ('the ancient city of Petra', 'Jordan', 1), ('Christ the Redeemer', 'Brazil', 0),
    ('Chichén Itzá', 'Mexico', 1), ('Stonehenge', 'United Kingdom', 0), ('the Acropolis', 'Greece', 0),
    ('the Sagrada Família', 'Spain', 1), ('Angkor Wat', 'Cambodia', 1), ('Neuschwanstein Castle', 'Germany', 1),
    ('the Leaning Tower of Pisa', 'Italy', 0), ('the Sydney Opera House', 'Australia', 0),
    ('the Burj Khalifa', 'United Arab Emirates', 0), ('Mount Rushmore', 'United States', 0),
    ('the Brandenburg Gate', 'Germany', 1), ('the Alhambra', 'Spain', 1), ('the Hagia Sophia', 'Turkey', 1),
    ("Saint Basil's Cathedral", 'Russia', 1), ('the Forbidden City', 'China', 1), ('the Terracotta Army', 'China', 1),
    ('Mount Fuji', 'Japan', 0), ('Table Mountain', 'South Africa', 1), ('Uluru', 'Australia', 1),
    ('the Moai statues of Easter Island', 'Chile', 2), ('Borobudur temple', 'Indonesia', 2),
    ('the Atomium', 'Belgium', 2), ('the Little Mermaid statue', 'Denmark', 2), ('the Charles Bridge', 'Czechia', 2),
    ('Mont Saint-Michel', 'France', 1), ('the Palace of Versailles', 'France', 0), ('the Trevi Fountain', 'Italy', 1),
    ('the Blue Mosque', 'Turkey', 1), ('Cappadocia', 'Turkey', 2), ('Ha Long Bay', 'Vietnam', 2),
    ('the Petronas Towers', 'Malaysia', 1), ('the CN Tower', 'Canada', 1), ('the Grand Canyon', 'United States', 0),
    ('Tower Bridge', 'United Kingdom', 0), ('the Cliffs of Moher', 'Ireland', 2), ('the Great Sphinx of Giza', 'Egypt', 0),
    ('Abu Simbel', 'Egypt', 2), ('the monasteries of Meteora', 'Greece', 2), ('Plitvice Lakes', 'Croatia', 2),
    ('Bran Castle', 'Romania', 2), ('Lake Bled', 'Slovenia', 2), ('the Golden Pavilion (Kinkaku-ji)', 'Japan', 2),
    ('Gyeongbokgung Palace', 'South Korea', 2), ('Wat Arun', 'Thailand', 2), ('Sigiriya rock fortress', 'Sri Lanka', 2),
    ('the Galápagos Islands', 'Ecuador', 1), ('the Salar de Uyuni salt flat', 'Bolivia', 2),
    ('the Perito Moreno Glacier', 'Argentina', 2), ('Copacabana Beach', 'Brazil', 1), ('Milford Sound', 'New Zealand', 2),
    ('the Serengeti', 'Tanzania', 1), ('Marina Bay Sands', 'Singapore', 1), ('the Louvre', 'France', 0),
    ('the Kremlin', 'Russia', 0), ('Machu Picchu', 'Peru', 0), ('the Parthenon', 'Greece', 0),
    ('the fjord of Geiranger', 'Norway', 2), ('Edinburgh Castle', 'United Kingdom', 1),
    ('the Blue Lagoon geothermal spa', 'Iceland', 2), ('the city of Timbuktu', 'Mali', 2),
    ('the Okavango Delta', 'Botswana', 2), ('Lake Baikal', 'Russia', 2),
])

table('Geography', 'Which river flows through {}?', [
    ('Paris', 'Seine', 0), ('London', 'Thames', 0), ('Rome', 'Tiber', 1), ('Vienna', 'Danube', 1),
    ('Budapest', 'Danube', 1), ('Cairo', 'Nile', 0), ('Prague', 'Vltava', 2), ('Lisbon', 'Tagus', 2),
    ('Dublin', 'Liffey', 2), ('Berlin', 'Spree', 2), ('Warsaw', 'Vistula', 2), ('Florence', 'Arno', 2),
    ('Seoul', 'Han', 2), ('Bangkok', 'Chao Phraya', 2), ('New Orleans', 'Mississippi', 1), ('Kyiv', 'Dnipro', 2),
    ('Hamburg', 'Elbe', 2), ('Cologne', 'Rhine', 1), ('Lyon', 'Rhône', 2), ('Seville', 'Guadalquivir', 2),
    ('Porto', 'Douro', 2), ('Washington, D.C.', 'Potomac', 2), ('Phnom Penh', 'Mekong', 2), ('Moscow', 'Moskva', 1),
    ('Varanasi', 'Ganges', 1), ('Khartoum', 'Nile', 2), ('Belgrade', 'Danube', 2), ('Bratislava', 'Danube', 2),
    ('Basel', 'Rhine', 2), ('Montreal', 'St. Lawrence', 2), ('Melbourne', 'Yarra', 2), ('Shanghai', 'Huangpu', 2),
    ('Baghdad', 'Tigris', 1), ('Dresden', 'Elbe', 2), ('Saint Petersburg', 'Neva', 2), ('Glasgow', 'Clyde', 2),
    ('Newcastle upon Tyne', 'Tyne', 1), ('Delhi', 'Yamuna', 2), ('Kolkata', 'Hooghly', 2),
])

table('Geography', 'What is the capital of the US state of {}?', [
    ('Alabama', 'Montgomery', 2), ('Alaska', 'Juneau', 2), ('Arizona', 'Phoenix', 1), ('Arkansas', 'Little Rock', 2),
    ('California', 'Sacramento', 1), ('Colorado', 'Denver', 1), ('Connecticut', 'Hartford', 2), ('Delaware', 'Dover', 2),
    ('Florida', 'Tallahassee', 1), ('Georgia', 'Atlanta', 1), ('Hawaii', 'Honolulu', 1), ('Idaho', 'Boise', 2),
    ('Illinois', 'Springfield', 2), ('Indiana', 'Indianapolis', 1), ('Iowa', 'Des Moines', 2), ('Kansas', 'Topeka', 2),
    ('Kentucky', 'Frankfort', 2), ('Louisiana', 'Baton Rouge', 2), ('Maine', 'Augusta', 2), ('Maryland', 'Annapolis', 2),
    ('Massachusetts', 'Boston', 1), ('Michigan', 'Lansing', 2), ('Minnesota', 'Saint Paul', 2), ('Mississippi', 'Jackson', 2),
    ('Missouri', 'Jefferson City', 2), ('Montana', 'Helena', 2), ('Nebraska', 'Lincoln', 2), ('Nevada', 'Carson City', 2),
    ('New Hampshire', 'Concord', 2), ('New Jersey', 'Trenton', 2), ('New Mexico', 'Santa Fe', 2), ('New York', 'Albany', 1),
    ('North Carolina', 'Raleigh', 2), ('North Dakota', 'Bismarck', 2), ('Ohio', 'Columbus', 2), ('Oklahoma', 'Oklahoma City', 1),
    ('Oregon', 'Salem', 2), ('Pennsylvania', 'Harrisburg', 2), ('Rhode Island', 'Providence', 2), ('South Carolina', 'Columbia', 2),
    ('South Dakota', 'Pierre', 2), ('Tennessee', 'Nashville', 1), ('Texas', 'Austin', 1), ('Utah', 'Salt Lake City', 1),
    ('Vermont', 'Montpelier', 2), ('Virginia', 'Richmond', 2), ('Washington', 'Olympia', 2), ('West Virginia', 'Charleston', 2),
    ('Wisconsin', 'Madison', 2), ('Wyoming', 'Cheyenne', 2),
])

table('Geography', 'What is the capital of the Canadian province or territory of {}?', [
    ('Ontario', 'Toronto', 1), ('Quebec', 'Quebec City', 1), ('British Columbia', 'Victoria', 2), ('Alberta', 'Edmonton', 2),
    ('Manitoba', 'Winnipeg', 2), ('Saskatchewan', 'Regina', 2), ('Nova Scotia', 'Halifax', 2), ('New Brunswick', 'Fredericton', 2),
    ('Newfoundland and Labrador', "St. John's", 2), ('Prince Edward Island', 'Charlottetown', 2), ('Yukon', 'Whitehorse', 2),
    ('Northwest Territories', 'Yellowknife', 2), ('Nunavut', 'Iqaluit', 2),
])

table('Geography', 'What is the capital of the Australian state or territory of {}?', [
    ('New South Wales', 'Sydney', 1), ('Victoria', 'Melbourne', 1), ('Queensland', 'Brisbane', 1),
    ('Western Australia', 'Perth', 1), ('South Australia', 'Adelaide', 2), ('Tasmania', 'Hobart', 2),
    ('the Northern Territory', 'Darwin', 2),
])

table('Geography', 'Which US state is nicknamed the "{}"?', [
    ('Sunshine State', 'Florida', 0), ('Lone Star State', 'Texas', 0), ('Golden State', 'California', 0),
    ('Empire State', 'New York', 1), ('Aloha State', 'Hawaii', 0), ('Grand Canyon State', 'Arizona', 0),
    ('Garden State', 'New Jersey', 2), ('Keystone State', 'Pennsylvania', 2), ('Bluegrass State', 'Kentucky', 2),
    ('Peach State', 'Georgia', 1), ('Evergreen State', 'Washington', 2), ('Silver State', 'Nevada', 2),
    ('Last Frontier', 'Alaska', 1), ('Show-Me State', 'Missouri', 2), ('Green Mountain State', 'Vermont', 2),
    ('Granite State', 'New Hampshire', 2), ('Hoosier State', 'Indiana', 2), ('Buckeye State', 'Ohio', 2),
    ('Badger State', 'Wisconsin', 2), ('Land of Lincoln', 'Illinois', 2), ('Volunteer State', 'Tennessee', 2),
    ('Pelican State', 'Louisiana', 2), ('First State', 'Delaware', 2), ('Ocean State', 'Rhode Island', 2),
    ('Treasure State', 'Montana', 2), ('Beehive State', 'Utah', 2), ('Centennial State', 'Colorado', 2),
    ('Sooner State', 'Oklahoma', 2), ('Tar Heel State', 'North Carolina', 2), ('Palmetto State', 'South Carolina', 2),
    ('Magnolia State', 'Mississippi', 2), ('Cornhusker State', 'Nebraska', 2), ('Hawkeye State', 'Iowa', 2),
    ('Natural State', 'Arkansas', 2), ('Equality State', 'Wyoming', 2), ('Gem State', 'Idaho', 2), ('Beaver State', 'Oregon', 2),
    ('Pine Tree State', 'Maine', 2), ('Mountain State', 'West Virginia', 2), ('Land of Enchantment', 'New Mexico', 2),
    ('Sunflower State', 'Kansas', 2), ('North Star State', 'Minnesota', 2), ('Old Dominion', 'Virginia', 2),
    ('Bay State', 'Massachusetts', 2), ('Constitution State', 'Connecticut', 2), ('Great Lakes State', 'Michigan', 2),
])

table('Geography', 'Which city is nicknamed "{}"?', [
    ('The Big Apple', 'New York City', 0), ('The Windy City', 'Chicago', 0), ('The City of Light', 'Paris', 1),
    ('The Eternal City', 'Rome', 1), ('The Big Easy', 'New Orleans', 1), ('Motor City', 'Detroit', 1),
    ('Sin City', 'Las Vegas', 0), ('The Emerald City', 'Seattle', 2), ('The Mile High City', 'Denver', 2),
    ('The City of Brotherly Love', 'Philadelphia', 1), ('Beantown', 'Boston', 2), ('The Big Smoke', 'London', 2),
    ('The Pink City', 'Jaipur', 2), ('Auld Reekie', 'Edinburgh', 2), ('Music City', 'Nashville', 1),
    ('The Magic City', 'Miami', 2), ('Space City', 'Houston', 2), ('The City of Angels', 'Los Angeles', 0),
    ('The Granite City', 'Aberdeen', 2), ('The Big Pineapple', 'Honolulu', 2),
])
# "Big Pineapple" is used loosely for several places; drop it to stay unambiguous.
SETS[-1]['rows'] = [r for r in SETS[-1]['rows'] if r[0] != 'The Big Pineapple']

# ---------------------------------------------------------------- Space
table('Space', 'Which planet does the moon {} orbit?', [
    ('Titan', 'Saturn', 1), ('Ganymede', 'Jupiter', 1), ('Io', 'Jupiter', 2), ('Europa', 'Jupiter', 1),
    ('Callisto', 'Jupiter', 2), ('Triton', 'Neptune', 2), ('Phobos', 'Mars', 1), ('Deimos', 'Mars', 2),
    ('Enceladus', 'Saturn', 2), ('Miranda', 'Uranus', 2), ('Titania', 'Uranus', 2), ('Oberon', 'Uranus', 2),
], pool=['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'])
table('Space', 'Counting from the Sun, which planet is number {} in our solar system?', [
    ('1', 'Mercury', 1), ('2', 'Venus', 1), ('3', 'Earth', 0), ('4', 'Mars', 1), ('5', 'Jupiter', 1),
    ('6', 'Saturn', 1), ('7', 'Uranus', 2), ('8', 'Neptune', 2),
])

# ---------------------------------------------------------------- Mythology
table('Mythology', 'What is the Roman name of the Greek god {}?', [
    ('Zeus', 'Jupiter', 1), ('Hera', 'Juno', 2), ('Poseidon', 'Neptune', 1), ('Ares', 'Mars', 1),
    ('Aphrodite', 'Venus', 1), ('Hermes', 'Mercury', 1), ('Athena', 'Minerva', 2), ('Artemis', 'Diana', 2),
    ('Hades', 'Pluto', 1), ('Hephaestus', 'Vulcan', 2), ('Dionysus', 'Bacchus', 2), ('Demeter', 'Ceres', 2),
    ('Hestia', 'Vesta', 2), ('Eros', 'Cupid', 1), ('Cronus', 'Saturn', 2),
])
table('Mythology', 'In Greek mythology, who was the god or goddess of {}?', [
    ('the sea', 'Poseidon', 0), ('the underworld', 'Hades', 1), ('war', 'Ares', 1), ('love and beauty', 'Aphrodite', 0),
    ('wisdom', 'Athena', 1), ('the hunt and the moon', 'Artemis', 2), ('wine and festivity', 'Dionysus', 2),
    ('fire and the forge', 'Hephaestus', 2), ('the harvest', 'Demeter', 2), ('the hearth', 'Hestia', 2),
    ('messengers and travellers', 'Hermes', 1), ('the sky and thunder', 'Zeus', 0),
])
table('Mythology', 'In Norse mythology, who is {}?', [
    ('the god of thunder', 'Thor', 0), ('the one-eyed chief of the gods', 'Odin', 1), ('the trickster god', 'Loki', 0),
    ('the goddess of love and fertility', 'Freyja', 2), ('the watchman of the Bifröst bridge', 'Heimdall', 2),
    ('the god of light and beauty, killed by mistletoe', 'Baldur', 2),
])
table('Mythology', 'In Egyptian mythology, who is {}?', [
    ('the sun god', 'Ra', 1), ('the jackal-headed god of embalming', 'Anubis', 1), ('the falcon-headed sky god', 'Horus', 2),
    ('the god of the dead and the afterlife', 'Osiris', 2), ('the goddess of magic and wife of Osiris', 'Isis', 2),
    ('the ibis-headed god of writing and wisdom', 'Thoth', 2), ('the cat goddess', 'Bastet', 2),
])

# ---------------------------------------------------------------- Nature
table('Nature', 'What is a group of {} called?', [
    ('owls', 'A parliament', 1), ('geese on the ground', 'A gaggle', 1), ('dolphins', 'A pod', 1),
    ('flamingos', 'A flamboyance', 2), ('giraffes', 'A tower', 2), ('rhinoceroses', 'A crash', 2),
    ('hippopotamuses', 'A bloat', 2), ('starlings', 'A murmuration', 2), ('larks', 'An exaltation', 2),
    ('ravens', 'An unkindness', 2), ('ferrets', 'A business', 2), ('zebras', 'A dazzle', 2),
    ('porcupines', 'A prickle', 2), ('leopards', 'A leap', 2), ('hyenas', 'A cackle', 2),
    ('kangaroos', 'A mob', 2), ('otters (on land)', 'A romp', 2), ('kittens', 'A kindle', 2),
    ('foxes', 'A skulk', 2), ('jellyfish', 'A smack', 2), ('sharks', 'A shiver', 2), ('cheetahs', 'A coalition', 2),
    ('rattlesnakes', 'A rhumba', 2), ('crows', 'A murder', 1), ('lions', 'A pride', 0),
])
table('Nature', 'What is a baby {} called?', [
    ('swan', 'Cygnet', 1), ('goose', 'Gosling', 1), ('deer', 'Fawn', 0), ('horse', 'Foal', 0), ('goat', 'Kid', 0),
    ('sheep', 'Lamb', 0), ('hare', 'Leveret', 2), ('owl', 'Owlet', 1), ('eagle', 'Eaglet', 1), ('frog', 'Tadpole', 0),
    ('llama', 'Cria', 2), ('eel', 'Elver', 2), ('pig', 'Piglet', 0), ('bear', 'Cub', 0), ('cat', 'Kitten', 0),
    ('seal', 'Pup', 1), ('kangaroo', 'Joey', 0), ('duck', 'Duckling', 0),
])
table('Nature', 'Which animal is known as {}?', [
    ('the "ship of the desert"', 'Camel', 0), ('the "king of the jungle"', 'Lion', 0), ('man\'s best friend', 'Dog', 0),
    ('the "sea cow"', 'Manatee', 2), ('the "river horse" (from its Greek name)', 'Hippopotamus', 1),
    ('the "unicorn of the sea"', 'Narwhal', 1)
])

# ---------------------------------------------------------------- Science
table('Science', 'What is the SI unit of {}?', [
    ('force', 'Newton', 1), ('energy', 'Joule', 1), ('power', 'Watt', 0), ('pressure', 'Pascal', 1),
    ('frequency', 'Hertz', 1), ('electric charge', 'Coulomb', 2), ('electric current', 'Ampere', 1),
    ('electrical resistance', 'Ohm', 1), ('thermodynamic temperature', 'Kelvin', 1), ('mass', 'Kilogram', 0),
    ('amount of substance', 'Mole', 2), ('luminous intensity', 'Candela', 2), ('magnetic flux', 'Weber', 2),
    ('capacitance', 'Farad', 2), ('inductance', 'Henry', 2), ('radioactivity', 'Becquerel', 2),
    ('magnetic flux density', 'Tesla', 2), ('voltage', 'Volt', 0),
])
table('Science', 'What is the chemical formula for {}?', [
    ('water', 'H₂O', 0), ('carbon dioxide', 'CO₂', 0), ('methane', 'CH₄', 1), ('ammonia', 'NH₃', 1),
    ('glucose', 'C₆H₁₂O₆', 2), ('ozone', 'O₃', 1), ('sulfuric acid', 'H₂SO₄', 2), ('hydrochloric acid', 'HCl', 1),
    ('baking soda (sodium bicarbonate)', 'NaHCO₃', 2), ('hydrogen peroxide', 'H₂O₂', 1), ('calcium carbonate', 'CaCO₃', 2),
    ('carbon monoxide', 'CO', 1), ('laughing gas (nitrous oxide)', 'N₂O', 2), ('table salt', 'NaCl', 0),
])
table('Science', 'Who {}?', [
    ('developed the three laws of motion', 'Isaac Newton', 0), ('created the first periodic table of the elements', 'Dmitri Mendeleev', 1),
    ('proposed that the Earth orbits the Sun in a 1543 book', 'Nicolaus Copernicus', 1),
    ("discovered four of Jupiter's moons in 1610", 'Galileo Galilei', 1), ('discovered X-rays in 1895', 'Wilhelm Röntgen', 2),
    ('discovered the atomic nucleus', 'Ernest Rutherford', 2), ('discovered the neutron in 1932', 'James Chadwick', 2),
    ('developed the first smallpox vaccine', 'Edward Jenner', 1), ('developed the first successful polio vaccine', 'Jonas Salk', 2),
    ('invented pasteurisation', 'Louis Pasteur', 1), ('invented dynamite', 'Alfred Nobel', 1),
    ('invented the World Wide Web', 'Tim Berners-Lee', 1), ('invented the telephone (patented 1876)', 'Alexander Graham Bell', 0),
    ('invented a movable-type printing press in Europe around 1440', 'Johannes Gutenberg', 1),
    ('improved the steam engine with a separate condenser', 'James Watt', 2),
    ('invented a reading system of raised dots for blind people', 'Louis Braille', 1),
    ('co-invented the telegraph code of dots and dashes', 'Samuel Morse', 1), ("invented the Rubik's Cube", 'Ernő Rubik', 1),
    ('created the Python programming language', 'Guido van Rossum', 2), ('created the Linux kernel', 'Linus Torvalds', 2),
    ('showed in 1929 that the universe is expanding', 'Edwin Hubble', 2),
    ('developed the theory of evolution by natural selection, with Alfred Russel Wallace', 'Charles Darwin', 0),
    ('discovered radium and polonium with her husband Pierre', 'Marie Curie', 0),
    ('pioneered alternating current motors and the Tesla coil', 'Nikola Tesla', 1),
    ('founded the Ford Motor Company and its Model T', 'Henry Ford', 0),
    ('made the first handheld mobile phone call in 1973', 'Martin Cooper', 2),
    ('invented the hovercraft', 'Christopher Cockerell', 2),
])

# ---------------------------------------------------------------- History and exploration
table('History', 'Who {}?', [
    ('led the first expedition to reach the South Pole, in 1911', 'Roald Amundsen', 2),
    ('reached the summit of Everest with Tenzing Norgay in 1953', 'Edmund Hillary', 1),
    ('was the first woman in space', 'Valentina Tereshkova', 1),
    ('was the first woman to fly solo across the Atlantic', 'Amelia Earhart', 1),
    ('made the first solo nonstop flight across the Atlantic, in 1927', 'Charles Lindbergh', 2),
    ('sailed across the Atlantic to the Americas in 1492', 'Christopher Columbus', 0),
    ('was the first European to reach India by sea, in 1498', 'Vasco da Gama', 2),
    ('first flew faster than the speed of sound, in 1947', 'Chuck Yeager', 2),
    ('led the Indian independence movement through non-violent resistance', 'Mahatma Gandhi', 0),
    ('gave the "I Have a Dream" speech in 1963', 'Martin Luther King Jr.', 0),
    ('became South Africa\'s first Black president in 1994', 'Nelson Mandela', 0),
    ('was the first female Prime Minister of the United Kingdom', 'Margaret Thatcher', 0),
    ('was the Macedonian king who built an empire stretching to India', 'Alexander the Great', 1),
    ('founded the Mongol Empire', 'Genghis Khan', 1), ('crowned himself Emperor of the French in 1804', 'Napoleon Bonaparte', 1),
    ('was the nurse known as "the Lady with the Lamp"', 'Florence Nightingale', 1),
    ('refused to give up her bus seat in Montgomery, Alabama, in 1955', 'Rosa Parks', 1),
    ('was the first Emperor of unified China', 'Qin Shi Huang', 2),
    ('was the Carthaginian general who crossed the Alps with elephants', 'Hannibal', 2),
    ('was the Russian leader of the 1917 October Revolution', 'Vladimir Lenin', 1),
    ('was the last Tsar of Russia', 'Nicholas II', 2), ('was the first Chancellor of the German Empire', 'Otto von Bismarck', 2),
])
_PRES = [(1, 'George Washington', 0), (2, 'John Adams', 1), (3, 'Thomas Jefferson', 1), (16, 'Abraham Lincoln', 0),
         (26, 'Theodore Roosevelt', 2), (32, 'Franklin D. Roosevelt', 1), (33, 'Harry S. Truman', 2),
         (34, 'Dwight D. Eisenhower', 2), (35, 'John F. Kennedy', 1), (36, 'Lyndon B. Johnson', 2), (37, 'Richard Nixon', 2),
         (40, 'Ronald Reagan', 2), (42, 'Bill Clinton', 2), (43, 'George W. Bush', 2), (44, 'Barack Obama', 1)]


def _ordinal(n):
    return f"{n}{'th' if 11 <= n % 100 <= 13 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')}"


table('History', 'Who was the {} President of the United States?', [(_ordinal(n), name, t) for n, name, t in _PRES],
      pool=[name for _, name, _ in _PRES] + ['Andrew Jackson', 'James Madison', 'Ulysses S. Grant', 'Woodrow Wilson',
                                            'Jimmy Carter', 'Gerald Ford', 'Herbert Hoover', 'Calvin Coolidge'])

_SUMMER = [('1896', 'Athens'), ('1900', 'Paris'), ('1908', 'London'), ('1912', 'Stockholm'), ('1920', 'Antwerp'),
           ('1928', 'Amsterdam'), ('1932', 'Los Angeles'), ('1936', 'Berlin'), ('1948', 'London'), ('1952', 'Helsinki'),
           ('1956', 'Melbourne'), ('1960', 'Rome'), ('1964', 'Tokyo'), ('1968', 'Mexico City'), ('1972', 'Munich'),
           ('1976', 'Montreal'), ('1980', 'Moscow'), ('1984', 'Los Angeles'), ('1988', 'Seoul'), ('1992', 'Barcelona'),
           ('1996', 'Atlanta'), ('2000', 'Sydney'), ('2004', 'Athens'), ('2008', 'Beijing'), ('2012', 'London'),
           ('2016', 'Rio de Janeiro'), ('2024', 'Paris')]
table('Sport', 'Which city hosted the {} Summer Olympics?',
      [(y, c, 1 if int(y) >= 1988 else 2) for y, c in _SUMMER])
_WINTER = [('1924', 'Chamonix'), ('1932', 'Lake Placid'), ('1952', 'Oslo'), ('1964', 'Innsbruck'), ('1968', 'Grenoble'),
           ('1972', 'Sapporo'), ('1984', 'Sarajevo'), ('1988', 'Calgary'), ('1992', 'Albertville'), ('1994', 'Lillehammer'),
           ('1998', 'Nagano'), ('2002', 'Salt Lake City'), ('2006', 'Turin'), ('2010', 'Vancouver'), ('2014', 'Sochi'),
           ('2018', 'Pyeongchang'), ('2022', 'Beijing')]
table('Sport', 'Which city hosted the {} Winter Olympics?', [(y, c, 1 if int(y) >= 2002 else 2) for y, c in _WINTER])
table('Sport', 'Which country hosted the {} FIFA World Cup?', [
    ('1930', 'Uruguay', 2), ('1934', 'Italy', 2), ('1950', 'Brazil', 2), ('1954', 'Switzerland', 2), ('1958', 'Sweden', 2),
    ('1962', 'Chile', 2), ('1966', 'England', 1), ('1970', 'Mexico', 2), ('1974', 'West Germany', 2), ('1978', 'Argentina', 2),
    ('1982', 'Spain', 2), ('1990', 'Italy', 2), ('1994', 'United States', 1), ('1998', 'France', 1), ('2006', 'Germany', 1),
    ('2010', 'South Africa', 1), ('2014', 'Brazil', 1), ('2018', 'Russia', 1), ('2022', 'Qatar', 0),
])
table('Sport', 'Which country won the {} FIFA World Cup?', [
    ('1930', 'Uruguay', 2), ('1950', 'Uruguay', 2), ('1954', 'West Germany', 2), ('1958', 'Brazil', 2), ('1966', 'England', 1),
    ('1970', 'Brazil', 2), ('1974', 'West Germany', 2), ('1978', 'Argentina', 2), ('1982', 'Italy', 2), ('1986', 'Argentina', 1),
    ('1990', 'West Germany', 2), ('1994', 'Brazil', 2), ('1998', 'France', 1), ('2002', 'Brazil', 1), ('2006', 'Italy', 1),
    ('2010', 'Spain', 1), ('2014', 'Germany', 1), ('2018', 'France', 1), ('2022', 'Argentina', 0),
], pool=['Brazil', 'West Germany', 'Italy', 'Argentina', 'France', 'Spain', 'England', 'Uruguay', 'Netherlands',
         'Croatia', 'Portugal'])
table('Sport', 'How many players does each side have on the field in {}?', [
    ('basketball', '5', 0), ('volleyball', '6', 1), ('ice hockey', '6', 1), ('baseball', '9', 1), ('rugby league', '13', 2),
    ('water polo', '7', 2), ('netball', '7', 2), ('Australian rules football', '18', 2), ('field hockey', '11', 1),
    ('Gaelic football', '15', 2), ('polo', '4', 2), ('American football', '11', 1),
], pool=[str(n) for n in range(4, 19)])
table('Sport', 'In which sport would you hear the term "{}"?', [
    ('birdie (one under par)', 'Golf', 0), ('slam dunk', 'Basketball', 0), ('home run', 'Baseball', 0), ('touchdown', 'American football', 0),
    ('checkmate', 'Chess', 0), ('ippon', 'Judo', 2), ('googly', 'Cricket', 2), ('deuce', 'Tennis', 1), ('scrum', 'Rugby', 1),
    ('puck', 'Ice hockey', 0), ('bullseye', 'Darts', 0), ('maximum break of 147', 'Snooker', 1), ('triple axel', 'Figure skating', 1),
    ('pommel horse', 'Gymnastics', 1), ('dressage', 'Equestrian', 2), ('épée', 'Fencing', 2), ('spare', 'Bowling', 1),
    ('chukka', 'Polo', 2), ('wicket', 'Cricket', 1), ('butterfly stroke', 'Swimming', 0), ('slalom', 'Skiing', 1),
    ('peloton', 'Cycling', 2), ('albatross (three under par)', 'Golf', 2), ('uppercut', 'Boxing', 0), ('caber toss', 'Highland games', 2),
    ('end zone', 'American football', 1), ('shuttlecock', 'Badminton', 0), ('free throw', 'Basketball', 0), ('try', 'Rugby', 1),
])

# ---------------------------------------------------------------- Music
table('Music', 'What nationality was the composer {}?', [
    ('Johann Sebastian Bach', 'German', 1), ('Ludwig van Beethoven', 'German', 1), ('Frédéric Chopin', 'Polish', 1),
    ('Pyotr Ilyich Tchaikovsky', 'Russian', 1), ('Antonio Vivaldi', 'Italian', 1), ('Giuseppe Verdi', 'Italian', 2),
    ('Giacomo Puccini', 'Italian', 2), ('Claude Debussy', 'French', 2), ('Maurice Ravel', 'French', 2),
    ('Joseph Haydn', 'Austrian', 2), ('Franz Schubert', 'Austrian', 2), ('Richard Wagner', 'German', 2),
    ('Johannes Brahms', 'German', 2), ('Franz Liszt', 'Hungarian', 2), ('Antonín Dvořák', 'Czech', 2),
    ('Edvard Grieg', 'Norwegian', 2), ('Jean Sibelius', 'Finnish', 2), ('Edward Elgar', 'English', 2),
    ('Sergei Rachmaninoff', 'Russian', 2), ('Gioachino Rossini', 'Italian', 2), ('Georges Bizet', 'French', 2),
    ('George Gershwin', 'American', 2), ('Aaron Copland', 'American', 2), ('Bedřich Smetana', 'Czech', 2),
])
table('Music', 'Which instrument family does the {} belong to?', [
    ('oboe', 'Woodwind', 1), ('trombone', 'Brass', 0), ('cello', 'Strings', 0), ('xylophone', 'Percussion', 0),
    ('bassoon', 'Woodwind', 1), ('French horn', 'Brass', 1), ('viola', 'Strings', 1), ('timpani', 'Percussion', 1),
    ('clarinet', 'Woodwind', 0), ('tuba', 'Brass', 0), ('harp', 'Strings', 1), ('piccolo', 'Woodwind', 1),
], pool=['Woodwind', 'Brass', 'Strings', 'Percussion'])

# ---------------------------------------------------------------- Food
table('Food', 'Which country is the dish {} from?', [
    ('paella', 'Spain', 0), ('kimchi', 'South Korea', 1), ('pad thai', 'Thailand', 0), ('pho', 'Vietnam', 1),
    ('haggis', 'Scotland', 0), ('goulash', 'Hungary', 1), ('moussaka', 'Greece', 1), ('Wiener schnitzel', 'Austria', 1),
    ('poutine', 'Canada', 1), ('feijoada', 'Brazil', 2), ('ceviche', 'Peru', 2), ('tagine', 'Morocco', 1),
    ('Peking duck', 'China', 0), ('fondue', 'Switzerland', 1), ('pierogi', 'Poland', 1), ('risotto', 'Italy', 0),
    ('ramen', 'Japan', 0), ('bulgogi', 'South Korea', 2), ('nasi goreng', 'Indonesia', 2), ('tom yum soup', 'Thailand', 1),
    ('gyros', 'Greece', 1), ('smørrebrød', 'Denmark', 2), ('bratwurst', 'Germany', 0), ('churros', 'Spain', 1),
    ('tacos', 'Mexico', 0), ('sushi', 'Japan', 0), ('lamingtons', 'Australia', 2), ('bobotie', 'South Africa', 2),
    ('borscht', 'Ukraine', 2), ('Yorkshire pudding', 'England', 1),
])
table('Food', 'Which country does {} cheese come from?', [
    ('Gouda', 'Netherlands', 1), ('Feta', 'Greece', 0), ('Cheddar', 'England', 0), ('Parmesan (Parmigiano-Reggiano)', 'Italy', 0),
    ('Brie', 'France', 1), ('Camembert', 'France', 1), ('Edam', 'Netherlands', 1), ('Gruyère', 'Switzerland', 1),
    ('Emmental', 'Switzerland', 2), ('Halloumi', 'Cyprus', 2), ('Stilton', 'England', 2), ('Roquefort', 'France', 2),
    ('Gorgonzola', 'Italy', 1), ('Jarlsberg', 'Norway', 2), ('Havarti', 'Denmark', 2),
])

# ---------------------------------------------------------------- Language
table('Language', 'In which language does "{}" mean "thank you"?', [
    ('Danke', 'German', 0), ('Merci', 'French', 0), ('Grazie', 'Italian', 0), ('Obrigado', 'Portuguese', 1),
    ('Arigatō', 'Japanese', 0), ('Spasibo', 'Russian', 1), ('Xièxie', 'Mandarin Chinese', 1), ('Kamsahamnida', 'Korean', 2),
    ('Asante', 'Swahili', 2), ('Efcharistó', 'Greek', 2), ('Tack', 'Swedish', 2), ('Kiitos', 'Finnish', 2),
    ('Köszönöm', 'Hungarian', 2), ('Teşekkürler', 'Turkish', 2), ('Shukran', 'Arabic', 2), ('Mahalo', 'Hawaiian', 2),
    ('Dziękuję', 'Polish', 2), ('Gracias', 'Spanish', 0), ('Dhanyavaad', 'Hindi', 2), ('Toda', 'Hebrew', 2),
])
table('Language', 'In which language is "{}" a common greeting?', [
    ('Hola', 'Spanish', 0), ('Bonjour', 'French', 0), ('Konnichiwa', 'Japanese', 0), ('Ni hao', 'Mandarin Chinese', 0),
    ('Annyeonghaseyo', 'Korean', 1), ('Namaste', 'Hindi', 0), ('Merhaba', 'Turkish', 2), ('Jambo', 'Swahili', 2),
    ('Aloha', 'Hawaiian', 0), ('Shalom', 'Hebrew', 1), ('Privet', 'Russian', 2), ('Sawasdee', 'Thai', 2),
    ('Xin chào', 'Vietnamese', 2), ('Kia ora', 'Māori', 2), ('Guten Tag', 'German', 0), ('Olá', 'Portuguese', 1),
])
