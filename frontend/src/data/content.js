const PLACEHOLDER = (w, h, text, colors) => {
  const [bg, fg] = colors
  return `https://placehold.co/${w}x${h}/${bg}/${fg}?text=${encodeURIComponent(text)}`
}

const PALETTES = [
  ['1a1a2e', 'e94560'], ['16213e', '0f3460'], ['0f0e17', 'ff8906'],
  ['2b2d42', 'ef233c'], ['121212', '00b4d8'], ['1b1b2f', 'e43f5a'],
  ['10002b', '9d4edd'], ['181818', 'e50914'], ['0d1117', '58a6ff'],
  ['1a1a1a', 'f5c518'], ['0b132b', '3a86ff'], ['1c1c1c', '00ff87'],
  ['2d0036', 'ff006e'], ['0a0a23', '6fffe9'], ['1e1e2e', 'fab387'],
]

function pick(arr, seed) { return arr[Math.abs(seed) % arr.length] }

function poster(title, idx) {
  const p = pick(PALETTES, idx)
  return PLACEHOLDER(300, 450, title.replace(/ /g, '+'), p)
}

function hero(title, idx) {
  const p = pick(PALETTES, idx + 3)
  return PLACEHOLDER(1200, 700, title.replace(/ /g, '+'), p)
}

export const apps = [
  { id: 'netflix', name: 'Netflix', color: '#e50914', logo: 'NETFLIX' },
  { id: 'disney', name: 'Disney+', color: '#113ccf', logo: 'Disney+' },
  { id: 'prime', name: 'Prime Video', color: '#00a8e1', logo: 'prime video' },
  { id: 'youtube', name: 'YouTube', color: '#ff0000', logo: 'YouTube' },
  { id: 'hbo', name: 'HBO Max', color: '#b535f6', logo: 'HBO' },
  { id: 'apple', name: 'Apple TV+', color: '#333333', logo: 'tv+' },
  { id: 'tubi', name: 'Tubi', color: '#fa382f', logo: 'tubi' },
  { id: 'pluto', name: 'Pluto TV', color: '#2b2b2b', logo: 'pluto tv' },
  { id: 'peacock', name: 'Peacock', color: '#000000', logo: 'Peacock' },
  { id: 'paramount', name: 'Paramount+', color: '#0064ff', logo: 'P+' },
]

export const availableServices = [
  { id: 'netflix', name: 'Netflix', color: '#e50914' },
  { id: 'prime', name: 'Prime Video', color: '#00a8e1' },
  { id: 'disney', name: 'Disney+', color: '#113ccf' },
  { id: 'hbo', name: 'HBO', color: '#b535f6' },
  { id: 'apple', name: 'Apple TV+', color: '#aaa' },
  { id: 'tubi', name: 'Tubi', color: '#fa382f' },
]

function randomServices(idx) {
  const count = 1 + (idx % 3)
  const start = idx % availableServices.length
  const result = []
  for (let i = 0; i < count; i++) {
    result.push(availableServices[(start + i) % availableServices.length])
  }
  return result
}

// export const genres = ['Action', 'Animation', 'Comedy', 'Documentary', 'Drama', 'Horror', 'Musical', 'Romance', 'Sci-Fi', 'Thriller']
export const genres = ['Action', 'Animation', 'Comedy', 'Crime', 'Documentary', 'Drama', 'Family', 'Horror', 'Romance', 'Science Fiction', 'Thriller']

const EXTRA_TITLES = [
  'Midnight Run', 'Iron Sky', 'Blue Horizon', 'The Verdict', 'Storm Chasers',
  'Lost Signal', 'Phantom Thread', 'Night Crawler', 'Deep Impact', 'Wild River',
  'Black Mirror', 'Solar Winds', 'The Outpost', 'Copper Trail', 'Rising Sun',
  'Frozen Ground', 'Red Planet', 'Golden Hour', 'Dark Waters', 'Silent Hill',
  'First Light', 'Last Stand', 'Echo Chamber', 'Bitter End', 'Paper Moon',
]

function padCategory(cat, minItems = 15) {
  if (cat.items.length >= minItems) return cat
  const extra = []
  for (let i = cat.items.length; i < minItems; i++) {
    const title = EXTRA_TITLES[(i + cat.id.charCodeAt(0)) % EXTRA_TITLES.length]
    extra.push({
      id: `${cat.id}-pad-${i}`,
      title,
      image: poster(title.replace(/ /g, '+'), i),
      year: 2020 + (i % 7),
      genres: [genres[i % genres.length], genres[(i + 3) % genres.length]],
      duration: `${1 + (i % 2)}h ${10 + (i * 7) % 50}m`,
      rating: ['PG', '12', '15', '18', 'U'][i % 5],
      description: `An engaging ${genres[i % genres.length].toLowerCase()} story that takes unexpected turns and keeps you on the edge of your seat.`,
      services: randomServices(i),
      heroImage: hero(title.replace(/ /g, '+'), i),
    })
  }
  return { ...cat, items: [...cat.items, ...extra] }
}

function padCategories(cats) {
  return cats.map(c => padCategory(c))
}

export const homeCategories = padCategories([
  {
    id: 'watch-now',
    title: 'Watch Now',
    items: [
      { id: 'wn1', title: 'Ballard', image: poster('Ballard', 0), year: 2026, genres: ['Drama', 'Thriller'], duration: '2h 05m', rating: '15', description: 'A small-town detective uncovers a web of secrets that threatens to tear apart the community she swore to protect.', services: randomServices(0), heroImage: hero('Ballard', 0) },
      { id: 'wn2', title: "Clarkson's Farm", image: poster("Clarkson's+Farm", 1), year: 2025, genres: ['Comedy', 'Reality'], duration: '50m', rating: 'PG', description: 'Follow the hilarious and often chaotic adventures of a celebrity attempting to run a thousand-acre farm in the English countryside.', services: randomServices(1), heroImage: hero("Clarkson's+Farm", 1) },
      { id: 'wn3', title: 'Zootopia', image: poster('Zootopia', 2), year: 2016, genres: ['Animation', 'Comedy'], duration: '1h 48m', rating: 'PG', description: 'In a city of anthropomorphic animals, a rabbit police officer and a cynical con artist fox must work together to uncover a conspiracy.', services: randomServices(2), heroImage: hero('Zootopia', 2) },
      { id: 'wn4', title: 'Badlands', image: poster('Badlands', 3), year: 2026, genres: ['Action', 'Drama'], duration: '1h 52m', rating: '15', description: 'A former soldier returns to the lawless borderlands to find the sister he left behind, only to discover she has become the most feared leader in the region.', services: randomServices(3), heroImage: hero('Badlands', 3) },
      { id: 'wn5', title: 'Sinners', image: poster('Sinners', 4), year: 2025, genres: ['Horror', 'Thriller'], duration: '2h 17m', rating: '18', description: 'Twin brothers return to their Southern hometown to start a juke joint, but a demonic force has other plans for the community.', services: randomServices(4), heroImage: hero('Sinners', 4) },
      { id: 'wn6', title: 'The Conjuring', image: poster('The+Conjuring', 5), year: 2013, genres: ['Horror'], duration: '1h 52m', rating: '15', description: 'Paranormal investigators Ed and Lorraine Warren work to help a family terrorized by a dark presence in their farmhouse.', services: randomServices(5), heroImage: hero('The+Conjuring', 5) },
      { id: 'wn7', title: 'Weapons', image: poster('Weapons', 6), year: 2026, genres: ['Action', 'Sci-Fi'], duration: '1h 58m', rating: '15', description: 'In a near-future arms race, a brilliant engineer must choose between loyalty to her country and saving humanity from a weapon she helped create.', services: randomServices(6), heroImage: hero('Weapons', 6) },
      { id: 'wn8', title: 'The Signal', image: poster('The+Signal', 7), year: 2026, genres: ['Sci-Fi', 'Thriller'], duration: '1h 45m', rating: '12', description: 'An astronomer receives a mysterious signal from deep space that seems to contain a message specifically for her.', services: randomServices(7), heroImage: hero('The+Signal', 7) },
    ],
  },
  {
    id: 'homegrown',
    title: 'Homegrown Movies & Series',
    items: [
      { id: 'hg1', title: 'The Odyssey', image: poster('The+Odyssey', 8), year: 2026, genres: ['Adventure', 'Drama'], duration: '2h 30m', rating: '12', description: 'An epic retelling of Homer\'s classic tale as a young soldier navigates the treacherous journey home from war.', services: randomServices(8), heroImage: hero('The+Odyssey', 8) },
      { id: 'hg2', title: 'The Dark Knight Rises', image: poster('Dark+Knight+Rises', 9), year: 2012, genres: ['Action', 'Drama'], duration: '2h 44m', rating: '12', description: 'Batman emerges from self-imposed exile when a new threat rises in Gotham. With the help of the enigmatic Catwoman, he must face Bane.', services: randomServices(9), heroImage: hero('Dark+Knight', 9) },
      { id: 'hg3', title: 'Inception', image: poster('Inception', 10), year: 2010, genres: ['Action', 'Sci-Fi'], duration: '2h 28m', rating: '12', description: 'A thief who enters the dreams of others to steal their secrets is given the inverse task of planting an idea into a CEO\'s mind.', services: randomServices(10), heroImage: hero('Inception', 10) },
      { id: 'hg4', title: 'Pirates of the Caribbean', image: poster('Pirates', 11), year: 2003, genres: ['Adventure', 'Comedy'], duration: '2h 23m', rating: '12', description: 'Captain Jack Sparrow teams up with a blacksmith to save the governor\'s daughter from a crew of cursed pirates.', services: randomServices(11), heroImage: hero('Pirates', 11) },
      { id: 'hg5', title: 'Harry Potter 7', image: poster('Harry+Potter+7', 12), year: 2011, genres: ['Fantasy', 'Adventure'], duration: '2h 10m', rating: '12', description: 'Harry, Ron, and Hermione set out on a perilous mission to track down and destroy the secret to Voldemort\'s immortality.', services: randomServices(12), heroImage: hero('Harry+Potter', 12) },
      { id: 'hg6', title: 'Crime 101', image: poster('Crime+101', 13), year: 2025, genres: ['Documentary', 'Crime'], duration: '55m', rating: '15', description: 'A deep dive into the world\'s most notorious criminal cases, told through the eyes of the detectives who solved them.', services: randomServices(13), heroImage: hero('Crime+101', 13) },
      { id: 'hg7', title: 'Mickey 17', image: poster('Mickey+17', 14), year: 2025, genres: ['Sci-Fi', 'Comedy'], duration: '2h 17m', rating: '15', description: 'An expendable worker sent on a human expedition to colonize an ice planet finds himself in a unique predicament.', services: randomServices(14), heroImage: hero('Mickey+17', 14) },
      { id: 'hg8', title: 'The Bone Temple', image: poster('Bone+Temple', 0), year: 2026, genres: ['Horror', 'Mystery'], duration: '1h 42m', rating: '18', description: 'An archaeologist discovers an ancient temple made entirely of human bones, and the spirits within are not at rest.', services: randomServices(0), heroImage: hero('Bone+Temple', 0) },
    ],
  },
  {
    id: 'holding-out',
    title: 'Holding Out for a Hero',
    items: [
      { id: 'hh1', title: 'One Piece', image: poster('One+Piece', 1), year: 1999, genres: ['Action & Adventure', 'Comedy', 'Animation'], duration: '24m', rating: '15', description: 'Years ago, the fearsome Pirate King, Gol D. Roger was executed leaving a huge pile of treasure and the famous "One Piece" behind.', services: randomServices(1), heroImage: hero('One+Piece', 1) },
      { id: 'hh2', title: 'My Hero Academia', image: poster('My+Hero+Academia', 2), year: 2016, genres: ['Animation', 'Action'], duration: '24m', rating: '12', description: 'A superhero-loving boy without any powers is determined to enroll in a prestigious hero academy and learn what it really means to be a hero.', services: randomServices(2), heroImage: hero('My+Hero+Academia', 2) },
      { id: 'hh3', title: 'Naruto', image: poster('Naruto', 3), year: 2002, genres: ['Animation', 'Action'], duration: '24m', rating: '12', description: 'A young ninja seeks recognition from his peers and dreams of becoming the village leader.', services: randomServices(3), heroImage: hero('Naruto', 3) },
      { id: 'hh4', title: 'She-Ra', image: poster('She-Ra', 4), year: 2018, genres: ['Animation', 'Fantasy'], duration: '24m', rating: 'PG', description: 'A warrior princess leads a rebellion against the evil forces threatening her world.', services: randomServices(4), heroImage: hero('She-Ra', 4) },
      { id: 'hh5', title: 'Sailor Moon', image: poster('Sailor+Moon', 5), year: 1992, genres: ['Animation', 'Fantasy'], duration: '24m', rating: 'PG', description: 'A clumsy schoolgirl discovers she has the power to transform into a magical warrior destined to save the world.', services: randomServices(5), heroImage: hero('Sailor+Moon', 5) },
      { id: 'hh6', title: 'Teen Titans', image: poster('Teen+Titans', 6), year: 2003, genres: ['Animation', 'Action'], duration: '22m', rating: 'PG', description: 'A team of young superheroes protects their city from an array of villains while navigating the challenges of teenage life.', services: randomServices(6), heroImage: hero('Teen+Titans', 6) },
      { id: 'hh7', title: 'Justice League', image: poster('Justice+League', 7), year: 2001, genres: ['Animation', 'Action'], duration: '22m', rating: 'PG', description: 'Earth\'s mightiest heroes unite to protect the planet from threats too powerful for any single hero to face alone.', services: randomServices(7), heroImage: hero('Justice+League', 7) },
    ],
  },
  {
    id: 'because-watched',
    title: 'Because You Watched',
    items: [
      { id: 'bw1', title: 'When The Light Breaks', image: poster('When+Light+Breaks', 8), year: 2024, genres: ['Drama', 'Romance'], duration: '1h 20m', rating: '12', description: 'An art student navigates grief and desire after an unexpected tragedy changes everything on the eve of her exhibition.', services: randomServices(8), heroImage: hero('When+Light+Breaks', 8) },
      { id: 'bw2', title: 'A Delicate Balance', image: poster('A+Delicate+Balance', 9), year: 2025, genres: ['Drama'], duration: '1h 55m', rating: '12', description: 'A comfortable suburban couple\'s world is turned upside down when friends arrive announcing they are too frightened to stay in their own home.', services: randomServices(9), heroImage: hero('Delicate+Balance', 9) },
      { id: 'bw3', title: 'Paradise Thorns', image: poster('Paradise+Thorns', 10), year: 2026, genres: ['Thriller'], duration: '1h 48m', rating: '15', description: 'A couple on a tropical getaway discovers that their luxury resort hides a dark secret beneath its picture-perfect facade.', services: randomServices(10), heroImage: hero('Paradise+Thorns', 10) },
      { id: 'bw4', title: 'The Last Supper', image: poster('The+Last+Supper', 11), year: 2025, genres: ['Drama', 'Historical'], duration: '2h 15m', rating: '15', description: 'A dramatization of the final days before a pivotal moment in history, told through the eyes of those who were there.', services: randomServices(11), heroImage: hero('Last+Supper', 11) },
      { id: 'bw5', title: 'From Ground Zero', image: poster('From+Ground+Zero', 12), year: 2024, genres: ['Documentary'], duration: '1h 30m', rating: '15', description: 'First-person accounts and rare footage document the human stories that emerged from the aftermath of a devastating event.', services: randomServices(12), heroImage: hero('Ground+Zero', 12) },
      { id: 'bw6', title: 'Bob Marley: One Love', image: poster('One+Love', 13), year: 2024, genres: ['Music', 'Drama'], duration: '1h 47m', rating: '12', description: 'The story of Bob Marley and how his music became a vehicle for revolution, peace, and unity across the world.', services: randomServices(13), heroImage: hero('One+Love', 13) },
      { id: 'bw7', title: 'The Greatest Showman', image: poster('Greatest+Showman', 14), year: 2017, genres: ['Musical', 'Drama'], duration: '1h 45m', rating: 'PG', description: 'The story of P.T. Barnum who rose from nothing to create a mesmerizing spectacle that became a worldwide sensation.', services: randomServices(14), heroImage: hero('Greatest+Showman', 14) },
    ],
  },
  {
    id: 'made-for-tv',
    title: 'Made for TV Movies',
    items: [
      { id: 'tv1', title: 'Camp Rock 3', image: poster('Camp+Rock+3', 0), year: 2026, genres: ['Music', 'Comedy', 'Drama'], duration: '1h 33m', rating: 'U', description: 'When pop group Connect 3 returns to Camp Rock to search for an opening act for their reunion tour, rising tensions and fierce competition test old friendships.', services: randomServices(0), heroImage: hero('Camp+Rock+3', 0) },
      { id: 'tv2', title: 'Murder Between Friends', image: poster('Murder+Between+Friends', 1), year: 2025, genres: ['Thriller', 'Mystery'], duration: '1h 28m', rating: '15', description: 'When a member of a close-knit book club is found dead, suspicion falls on everyone who was at the last meeting.', services: randomServices(1), heroImage: hero('Murder+Friends', 1) },
      { id: 'tv3', title: 'Hierarchy', image: poster('Hierarchy', 2), year: 2024, genres: ['Drama', 'Thriller'], duration: '50m', rating: '15', description: 'A scholarship student enters an elite school where the top 1% rule, and soon threatens to disrupt the established social order.', services: randomServices(2), heroImage: hero('Hierarchy', 2) },
      { id: 'tv4', title: 'Zombies 4', image: poster('Zombies+4', 3), year: 2025, genres: ['Musical', 'Comedy'], duration: '1h 30m', rating: 'PG', description: 'The students of Seabrook must face a new supernatural threat while preparing for the biggest school event of the year.', services: randomServices(3), heroImage: hero('Zombies+4', 3) },
      { id: 'tv5', title: 'Sharks Up Close', image: poster('Sharks+Up+Close', 4), year: 2025, genres: ['Documentary'], duration: '48m', rating: 'PG', description: 'Marine biologists use cutting-edge technology to study shark behavior in ways never before possible.', services: randomServices(4), heroImage: hero('Sharks+Close', 4) },
      { id: 'tv6', title: 'Jim Thorpe', image: poster('Jim+Thorpe', 5), year: 2026, genres: ['Drama', 'Sports'], duration: '2h 05m', rating: '12', description: 'The incredible story of Jim Thorpe, the Native American who became the world\'s greatest athlete against all odds.', services: randomServices(5), heroImage: hero('Jim+Thorpe', 5) },
    ],
  },
])

export const movieCategories = padCategories([
  {
    id: 'retro',
    title: 'Retro Movies',
    items: [
      { id: 'r1', title: 'The Shawshank Redemption', image: poster('Shawshank', 0), year: 1994, genres: ['Drama'], duration: '2h 22m', rating: '15', description: 'Two imprisoned men bond over a number of years, finding solace and eventual redemption through acts of common decency.', services: randomServices(0), heroImage: hero('Shawshank', 0) },
      { id: 'r2', title: 'The Godfather', image: poster('The+Godfather', 1), year: 1972, genres: ['Crime', 'Drama'], duration: '2h 55m', rating: '18', description: 'The aging patriarch of an organized crime dynasty transfers control of his clandestine empire to his reluctant youngest son.', services: randomServices(1), heroImage: hero('Godfather', 1) },
      { id: 'r3', title: "Schindler's List", image: poster("Schindler's+List", 2), year: 1993, genres: ['Drama', 'Historical'], duration: '3h 15m', rating: '15', description: 'In German-occupied Poland during World War II, industrialist Oskar Schindler gradually becomes concerned for his Jewish workforce.', services: randomServices(2), heroImage: hero('Schindlers+List', 2) },
      { id: 'r4', title: 'The Green Mile', image: poster('The+Green+Mile', 3), year: 1999, genres: ['Drama', 'Fantasy'], duration: '3h 09m', rating: '18', description: 'The lives of guards on Death Row are affected by one of their charges: a man accused of murder who has a mysterious gift.', services: randomServices(3), heroImage: hero('Green+Mile', 3) },
      { id: 'r5', title: 'Pulp Fiction', image: poster('Pulp+Fiction', 4), year: 1994, genres: ['Crime', 'Drama'], duration: '2h 34m', rating: '18', description: 'The lives of two mob hitmen, a boxer, a gangster and his wife intertwine in four tales of violence and redemption.', services: randomServices(4), heroImage: hero('Pulp+Fiction', 4) },
      { id: 'r6', title: 'Forrest Gump', image: poster('Forrest+Gump', 5), year: 1994, genres: ['Comedy', 'Drama', 'Romance'], duration: '2h 22m', rating: '12', description: 'A man with a low IQ has accomplished great things in his life and been present during significant historic events.', services: randomServices(5), heroImage: hero('Forrest+Gump', 5) },
      { id: 'r7', title: 'GoodFellas', image: poster('GoodFellas', 6), year: 1990, genres: ['Crime', 'Drama'], duration: '2h 26m', rating: '18', description: 'The story of Henry Hill and his life in the mob, covering his relationship with his wife and his partners in crime.', services: randomServices(6), heroImage: hero('GoodFellas', 6) },
    ],
  },
  {
    id: 'drama-dose',
    title: 'A Dose of Drama',
    items: [
      { id: 'dd1', title: 'Forrest Gump', image: poster('Forrest+Gump', 5), year: 1994, genres: ['Comedy', 'Drama', 'Romance'], duration: '2h 22m', rating: '12', description: 'A man with a low IQ has accomplished great things in his life and been present during significant historic events.', services: randomServices(5), heroImage: hero('Forrest+Gump', 5) },
      { id: 'dd2', title: 'The Pianist', image: poster('The+Pianist', 7), year: 2002, genres: ['Drama', 'Historical'], duration: '2h 30m', rating: '15', description: 'A Polish Jewish musician struggles to survive the destruction of the Warsaw ghetto in World War II.', services: randomServices(7), heroImage: hero('The+Pianist', 7) },
      { id: 'dd3', title: 'Apocalypse Now', image: poster('Apocalypse+Now', 8), year: 1979, genres: ['Drama', 'War'], duration: '2h 33m', rating: '18', description: 'A U.S. Army officer serving in Vietnam is tasked with assassinating a renegade Special Forces colonel.', services: randomServices(8), heroImage: hero('Apocalypse+Now', 8) },
      { id: 'dd4', title: 'Saving Private Ryan', image: poster('Saving+Pvt+Ryan', 9), year: 1998, genres: ['Drama', 'War'], duration: '2h 49m', rating: '15', description: 'Following the Normandy landings, a group of U.S. soldiers go behind enemy lines to retrieve a paratrooper whose brothers have been killed in action.', services: randomServices(9), heroImage: hero('Saving+Ryan', 9) },
      { id: 'dd5', title: 'Django Unchained', image: poster('Django', 10), year: 2012, genres: ['Drama', 'Western'], duration: '2h 45m', rating: '18', description: 'With the help of a German bounty hunter, a freed slave sets out to rescue his wife from a brutal Mississippi plantation owner.', services: randomServices(10), heroImage: hero('Django', 10) },
      { id: 'dd6', title: 'Good Will Hunting', image: poster('Good+Will+Hunting', 11), year: 1997, genres: ['Drama', 'Romance'], duration: '2h 06m', rating: '15', description: 'Will Hunting, a janitor at M.I.T., has a gift for mathematics, but needs help from a psychologist to find direction in his life.', services: randomServices(11), heroImage: hero('Good+Will+Hunting', 11) },
      { id: 'dd7', title: 'Wolf of Wall Street', image: poster('Wolf+Wall+Street', 12), year: 2013, genres: ['Drama', 'Comedy'], duration: '3h', rating: '18', description: 'Based on the true story of Jordan Belfort, from his rise to a wealthy stock-broker to his fall involving crime and corruption.', services: randomServices(12), heroImage: hero('Wolf+Wall+St', 12) },
    ],
  },
  {
    id: 'others-watching',
    title: 'Others Are Watching',
    items: [
      { id: 'ow1', title: 'Carrie', image: poster('Carrie', 13), year: 2013, genres: ['Drama', 'Horror'], duration: '1h 41m', rating: '15', description: 'An awkward, telekinetic teenage girl is the object of relentless bullying at school and an oppressively religious mother at home.', services: randomServices(13), heroImage: hero('Carrie', 13) },
      { id: 'ow2', title: 'Red Dawn', image: poster('Red+Dawn', 14), year: 2012, genres: ['Action', 'Drama'], duration: '1h 33m', rating: '12', description: 'A group of teenagers look to save their town from an ideological occupation by a foreign power.', services: randomServices(14), heroImage: hero('Red+Dawn', 14) },
      { id: 'ow3', title: 'The Smurfs', image: poster('The+Smurfs', 0), year: 2011, genres: ['Animation', 'Comedy'], duration: '1h 43m', rating: 'U', description: 'When the evil wizard Gargamel chases the tiny blue Smurfs out of their village, they tumble from their magical world into New York City.', services: randomServices(0), heroImage: hero('Smurfs', 0) },
      { id: 'ow4', title: 'Insidious: The Last Key', image: poster('Insidious', 1), year: 2018, genres: ['Horror', 'Thriller'], duration: '1h 43m', rating: '15', description: 'Parapsychologist Dr. Elise Rainier faces her most fearsome and personal haunting yet, in her own family home.', services: randomServices(1), heroImage: hero('Insidious', 1) },
      { id: 'ow5', title: 'Shrek the Third', image: poster('Shrek+3', 2), year: 2007, genres: ['Animation', 'Comedy'], duration: '1h 33m', rating: 'U', description: 'When his father-in-law King Harold suddenly croaks, Shrek sets out to find a suitable heir for Far Far Away.', services: randomServices(2), heroImage: hero('Shrek+3', 2) },
      { id: 'ow6', title: 'The Revenant', image: poster('The+Revenant', 3), year: 2015, genres: ['Action', 'Drama'], duration: '2h 36m', rating: '15', description: 'A frontiersman on a fur trading expedition in the 1820s fights for survival after being mauled by a bear and left for dead.', services: randomServices(3), heroImage: hero('The+Revenant', 3) },
      { id: 'ow7', title: 'Mandalorian & Grogu', image: poster('Mandalorian', 4), year: 2025, genres: ['Action', 'Sci-Fi'], duration: '1h 55m', rating: '12', description: 'The Mandalorian and Grogu embark on their most dangerous mission yet in this epic big-screen adventure.', services: randomServices(4), heroImage: hero('Mandalorian', 4) },
    ],
  },
  {
    id: 'new-releases',
    title: 'New Releases',
    items: [
      { id: 'nr1', title: 'The Last Sunrise', image: poster('Last+Sunrise', 5), year: 2026, genres: ['Romance', 'Drama'], duration: '1h 47m', rating: '18', description: 'Ry, a college student with a chronic illness, escapes to Mallorca for the summer with her mother, where she unexpectedly falls for a local.', services: randomServices(5), heroImage: hero('Last+Sunrise', 5) },
      { id: 'nr2', title: "Devil's Mouth", image: poster("Devil's+Mouth", 6), year: 2026, genres: ['Horror', 'Thriller'], duration: '1h 38m', rating: '18', description: 'A group of cave divers discover an entrance to something that should have remained hidden beneath the earth.', services: randomServices(6), heroImage: hero("Devil's+Mouth", 6) },
      { id: 'nr3', title: 'Minions & Monsters', image: poster('Minions+Monsters', 7), year: 2026, genres: ['Animation', 'Comedy'], duration: '1h 30m', rating: 'U', description: 'The Minions accidentally unleash a horde of legendary monsters and must work together to save the world they almost destroyed.', services: randomServices(7), heroImage: hero('Minions', 7) },
      { id: 'nr4', title: 'The Last Scene', image: poster('The+Last+Scene', 8), year: 2026, genres: ['Drama', 'Romance'], duration: '1h 42m', rating: '15', description: 'Two struggling actors fall in love during the production of what might be their final chance at stardom.', services: randomServices(8), heroImage: hero('Last+Scene', 8) },
      { id: 'nr5', title: 'Moana 2', image: poster('Moana+2', 9), year: 2024, genres: ['Animation', 'Adventure'], duration: '1h 40m', rating: 'PG', description: 'Moana journeys to the far seas of Oceania after receiving an unexpected call from her wayfinding ancestors.', services: randomServices(9), heroImage: hero('Moana+2', 9) },
      { id: 'nr6', title: 'Furious', image: poster('Furious', 10), year: 2026, genres: ['Action', 'Thriller'], duration: '2h 10m', rating: '15', description: 'A new generation of street racers must outrun a global crime syndicate in the most explosive chapter yet.', services: randomServices(10), heroImage: hero('Furious', 10) },
      { id: 'nr7', title: 'Pompeii', image: poster('Pompeii', 11), year: 2026, genres: ['Action', 'Historical'], duration: '1h 52m', rating: '12', description: 'A slave-turned-gladiator finds himself in a race against time to save his true love as the volcano erupts.', services: randomServices(11), heroImage: hero('Pompeii', 11) },
    ],
  },
])

export const tvSeriesCategories = padCategories([
  {
    id: 'trending-series',
    title: 'Trending Series',
    items: [
      { id: 'ts1', title: 'Stranger Things 5', image: poster('Stranger+Things', 0), year: 2025, genres: ['Sci-Fi', 'Horror'], duration: '55m', rating: '15', description: 'The final chapter of the Hawkins saga brings all our heroes together for one last battle against the Upside Down.', services: randomServices(0), heroImage: hero('Stranger+Things', 0) },
      { id: 'ts2', title: 'The Bear S4', image: poster('The+Bear', 1), year: 2026, genres: ['Drama', 'Comedy'], duration: '30m', rating: '15', description: 'Carmy continues his quest to transform a Chicago beef stand into a fine dining restaurant while managing his personal demons.', services: randomServices(1), heroImage: hero('The+Bear', 1) },
      { id: 'ts3', title: 'House of the Dragon', image: poster('House+Dragon', 2), year: 2024, genres: ['Fantasy', 'Drama'], duration: '60m', rating: '18', description: 'The Targaryen civil war reaches its most dramatic chapters as dragons clash and alliances crumble.', services: randomServices(2), heroImage: hero('House+Dragon', 2) },
      { id: 'ts4', title: 'Severance S2', image: poster('Severance', 3), year: 2025, genres: ['Sci-Fi', 'Thriller'], duration: '50m', rating: '15', description: 'Mark and his friends navigate the aftermath of the overtime contingency as they uncover more secrets about Lumon Industries.', services: randomServices(3), heroImage: hero('Severance', 3) },
      { id: 'ts5', title: 'The Diplomat S3', image: poster('The+Diplomat', 4), year: 2026, genres: ['Political', 'Thriller'], duration: '55m', rating: '15', description: 'Ambassador Kate Wyler faces her most dangerous crisis yet as international tensions threaten to boil over.', services: randomServices(4), heroImage: hero('Diplomat', 4) },
      { id: 'ts6', title: 'Shogun S2', image: poster('Shogun', 5), year: 2026, genres: ['Drama', 'Historical'], duration: '60m', rating: '18', description: 'The epic saga continues as political intrigue and warfare reshape feudal Japan.', services: randomServices(5), heroImage: hero('Shogun', 5) },
      { id: 'ts7', title: 'Andor S2', image: poster('Andor', 6), year: 2025, genres: ['Sci-Fi', 'Drama'], duration: '50m', rating: '12', description: 'Cassian Andor\'s journey toward becoming a rebel leader reaches its climactic conclusion.', services: randomServices(6), heroImage: hero('Andor', 6) },
    ],
  },
  {
    id: 'binge-worthy',
    title: 'Binge-Worthy',
    items: [
      { id: 'bw1', title: 'Breaking Bad', image: poster('Breaking+Bad', 7), year: 2008, genres: ['Crime', 'Drama'], duration: '50m', rating: '18', description: 'A chemistry teacher diagnosed with cancer turns to manufacturing methamphetamine to secure his family\'s future.', services: randomServices(7), heroImage: hero('Breaking+Bad', 7) },
      { id: 'bw2', title: 'Game of Thrones', image: poster('Game+of+Thrones', 8), year: 2011, genres: ['Fantasy', 'Drama'], duration: '60m', rating: '18', description: 'Nine noble families wage war against each other in order to gain control over the mythical land of Westeros.', services: randomServices(8), heroImage: hero('Game+of+Thrones', 8) },
      { id: 'bw3', title: 'The Wire', image: poster('The+Wire', 9), year: 2002, genres: ['Crime', 'Drama'], duration: '60m', rating: '18', description: 'Baltimore drug scene through the eyes of law enforcers as well as the drug dealers and users.', services: randomServices(9), heroImage: hero('The+Wire', 9) },
      { id: 'bw4', title: 'Chernobyl', image: poster('Chernobyl', 10), year: 2019, genres: ['Drama', 'Historical'], duration: '65m', rating: '15', description: 'The true story of one of the worst man-made catastrophes in history and the brave men and women who fought to save Europe.', services: randomServices(10), heroImage: hero('Chernobyl', 10) },
      { id: 'bw5', title: 'Dark', image: poster('Dark', 11), year: 2017, genres: ['Sci-Fi', 'Mystery'], duration: '60m', rating: '15', description: 'A missing child causes four families to help each other for answers, unraveling a mind-bending mystery across several generations.', services: randomServices(11), heroImage: hero('Dark', 11) },
      { id: 'bw6', title: 'Fleabag', image: poster('Fleabag', 12), year: 2016, genres: ['Comedy', 'Drama'], duration: '25m', rating: '15', description: 'A dry-witted woman navigates life in London while breaking the fourth wall to share her observations.', services: randomServices(12), heroImage: hero('Fleabag', 12) },
    ],
  },
  {
    id: 'comedy-corner',
    title: 'Comedy Corner',
    items: [
      { id: 'cc1', title: 'Ted Lasso', image: poster('Ted+Lasso', 13), year: 2020, genres: ['Comedy', 'Drama'], duration: '35m', rating: '12', description: 'American college football coach Ted Lasso heads to London to manage AFC Richmond.', services: randomServices(13), heroImage: hero('Ted+Lasso', 13) },
      { id: 'cc2', title: 'The Office', image: poster('The+Office', 14), year: 2005, genres: ['Comedy'], duration: '22m', rating: '12', description: 'A mockumentary on a group of typical office workers at a paper company in Scranton, Pennsylvania.', services: randomServices(14), heroImage: hero('The+Office', 14) },
      { id: 'cc3', title: 'Brooklyn Nine-Nine', image: poster('Brooklyn+99', 0), year: 2013, genres: ['Comedy', 'Crime'], duration: '22m', rating: '12', description: 'Comedy series following the exploits of Det. Jake Peralta and his diverse, lovable colleagues.', services: randomServices(0), heroImage: hero('Brooklyn+99', 0) },
      { id: 'cc4', title: 'Schitt\'s Creek', image: poster("Schitt's+Creek", 1), year: 2015, genres: ['Comedy'], duration: '22m', rating: '12', description: 'A wealthy family suddenly finds themselves broke and must rebuild their lives in a small town they once bought as a joke.', services: randomServices(1), heroImage: hero("Schitt's+Creek", 1) },
      { id: 'cc5', title: 'Abbott Elementary', image: poster('Abbott+Elementary', 2), year: 2021, genres: ['Comedy'], duration: '22m', rating: 'PG', description: 'A group of dedicated teachers are brought together in one of the worst public schools in the country.', services: randomServices(2), heroImage: hero('Abbott+Elementary', 2) },
      { id: 'cc6', title: 'What We Do in the Shadows', image: poster('Shadows', 3), year: 2019, genres: ['Comedy', 'Horror'], duration: '25m', rating: '15', description: 'A documentary-style look into the daily lives of four vampires who\'ve lived together for over 100 years.', services: randomServices(3), heroImage: hero('Shadows', 3) },
    ],
  },
])

export const liveTvChannels = [
  { id: 'ch1', name: 'BBC One', category: 'Entertainment', currentShow: 'EastEnders', image: poster('BBC+One', 0), color: '#c8102e' },
  { id: 'ch2', name: 'ITV', category: 'Entertainment', currentShow: 'Coronation Street', image: poster('ITV', 1), color: '#1c6db5' },
  { id: 'ch3', name: 'Channel 4', category: 'Entertainment', currentShow: 'Gogglebox', image: poster('Channel+4', 2), color: '#333' },
  { id: 'ch4', name: 'BBC Two', category: 'Factual', currentShow: 'Newsnight', image: poster('BBC+Two', 3), color: '#3c8516' },
  { id: 'ch5', name: 'Sky Sports', category: 'Sports', currentShow: 'Premier League Live', image: poster('Sky+Sports', 4), color: '#c41017' },
  { id: 'ch6', name: 'CNN', category: 'News', currentShow: 'Breaking News', image: poster('CNN', 5), color: '#c41017' },
  { id: 'ch7', name: 'Discovery', category: 'Factual', currentShow: 'Gold Rush', image: poster('Discovery', 6), color: '#1c3d6e' },
  { id: 'ch8', name: 'Comedy Central', category: 'Entertainment', currentShow: 'South Park', image: poster('Comedy+Central', 7), color: '#ffcc00' },
  { id: 'ch9', name: 'ESPN', category: 'Sports', currentShow: 'SportsCenter', image: poster('ESPN', 8), color: '#c41017' },
  { id: 'ch10', name: 'National Geographic', category: 'Factual', currentShow: 'Wild Antarctica', image: poster('NatGeo', 9), color: '#ffc800' },
  { id: 'ch11', name: 'Sky News', category: 'News', currentShow: 'Live Report', image: poster('Sky+News', 10), color: '#9e1b20' },
  { id: 'ch12', name: 'MTV', category: 'Entertainment', currentShow: 'Ridiculousness', image: poster('MTV', 11), color: '#000' },
]
