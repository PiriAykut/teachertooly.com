// Ready families: rows of people [id, name, sex, born, died, from], unions [id, one, other].
// The first is made up; the others are of history, with the dates historians agree on.
const people = (rows) => rows.map(([id, name, g, b = null, d = null, from = null, note = ""]) => ({ id, name, g, b, d, from, note, c: null, pic: null }));
const unions = (rows) => rows.map(([id, a, b = null]) => ({ id, a, b }));

export const families = {
  family: {
    tr: {
      title: "Ailem", me: "deniz",
      people: people([["hatice", "Hatice", "f", 1952], ["mehmet", "Mehmet", "m", 1949], ["zeynep", "Zeynep", "f", 1955], ["ali", "Ali", "m", 1953], ["elif", "Elif", "f", 1976, null, "u1"], ["murat", "Murat", "m", 1979, null, "u1"], ["ayse", "Ayşe", "f", 1981, null, "u2"], ["can", "Can", "m", 1985, null, "u2"], ["okan", "Okan", "m", 1974], ["ece", "Ece", "f", 2008, null, "u4"], ["deniz", "Deniz", "f", 2014, null, "u3"], ["efe", "Efe", "m", 2017, null, "u3"]]),
      unions: unions([["u1", "hatice", "mehmet"], ["u2", "zeynep", "ali"], ["u4", "okan", "elif"], ["u3", "murat", "ayse"]]),
    },
    en: {
      title: "My Family", me: "emma",
      people: people([["rose", "Rose", "f", 1952], ["george", "George", "m", 1949], ["helen", "Helen", "f", 1955], ["frank", "Frank", "m", 1953], ["kate", "Kate", "f", 1976, null, "u1"], ["david", "David", "m", 1979, null, "u1"], ["laura", "Laura", "f", 1981, null, "u2"], ["peter", "Peter", "m", 1985, null, "u2"], ["mark", "Mark", "m", 1974], ["lucy", "Lucy", "f", 2008, null, "u4"], ["emma", "Emma", "f", 2014, null, "u3"], ["jack", "Jack", "m", 2017, null, "u3"]]),
      unions: unions([["u1", "rose", "george"], ["u2", "helen", "frank"], ["u4", "mark", "kate"], ["u3", "david", "laura"]]),
    },
  },
  ottoman: {
    tr: {
      title: "Fatih'ten II. Selim'e Osmanlı Hanedanı", me: "suleyman",
      people: people([["fatih", "Fatih Sultan Mehmed", "m", 1432, 1481, null, "1451–1481"], ["bayezid", "II. Bayezid", "m", 1447, 1512, "u1", "1481–1512"], ["cem", "Cem Sultan", "m", 1459, 1495, "u1"], ["ahmed", "Şehzade Ahmed", "m", null, 1513, "u2"], ["korkut", "Şehzade Korkut", "m", null, 1513, "u2"], ["yavuz", "Yavuz Sultan Selim", "m", 1470, 1520, "u2", "1512–1520"], ["mahidevran", "Mahidevran", "f", null, 1581], ["suleyman", "Kanuni Sultan Süleyman", "m", 1494, 1566, "u3", "1520–1566"], ["hurrem", "Hürrem Sultan", "f", null, 1558], ["mustafa", "Şehzade Mustafa", "m", 1515, 1553, "u4"], ["mehmed", "Şehzade Mehmed", "m", 1521, 1543, "u5"], ["mihrimah", "Mihrimah Sultan", "f", 1522, 1578, "u5"], ["selim", "II. Selim", "m", 1524, 1574, "u5", "1566–1574"]]),
      unions: unions([["u1", "fatih"], ["u2", "bayezid"], ["u3", "yavuz"], ["u4", "mahidevran", "suleyman"], ["u5", "suleyman", "hurrem"]]),
    },
    en: {
      title: "The Ottomans From Mehmed II To Selim II", me: "suleyman",
      people: people([["fatih", "Mehmed II The Conqueror", "m", 1432, 1481, null, "1451–1481"], ["bayezid", "Bayezid II", "m", 1447, 1512, "u1", "1481–1512"], ["cem", "Cem Sultan", "m", 1459, 1495, "u1"], ["ahmed", "Prince Ahmed", "m", null, 1513, "u2"], ["korkut", "Prince Korkut", "m", null, 1513, "u2"], ["yavuz", "Selim I", "m", 1470, 1520, "u2", "1512–1520"], ["mahidevran", "Mahidevran", "f", null, 1581], ["suleyman", "Suleiman The Magnificent", "m", 1494, 1566, "u3", "1520–1566"], ["hurrem", "Hürrem Sultan", "f", null, 1558], ["mustafa", "Prince Mustafa", "m", 1515, 1553, "u4"], ["mehmed", "Prince Mehmed", "m", 1521, 1543, "u5"], ["mihrimah", "Mihrimah Sultan", "f", 1522, 1578, "u5"], ["selim", "Selim II", "m", 1524, 1574, "u5", "1566–1574"]]),
      unions: unions([["u1", "fatih"], ["u2", "bayezid"], ["u3", "yavuz"], ["u4", "mahidevran", "suleyman"], ["u5", "suleyman", "hurrem"]]),
    },
  },
  tudor: {
    tr: {
      title: "Tudor Hanedanı", me: "elizabeth1",
      people: people([["henry7", "VII. Henry", "m", 1457, 1509, null, "1485–1509"], ["york", "Yorklu Elizabeth", "f", 1466, 1503], ["arthur", "Arthur", "m", 1486, 1502, "u1"], ["margaret", "Margaret", "f", 1489, 1541, "u1"], ["catherine", "Aragonlu Catherine", "f", 1485, 1536], ["henry8", "VIII. Henry", "m", 1491, 1547, "u1", "1509–1547"], ["anne", "Anne Boleyn", "f", null, 1536], ["mary1", "I. Mary", "f", 1516, 1558, "u2", "1553–1558"], ["elizabeth1", "I. Elizabeth", "f", 1533, 1603, "u3", "1558–1603"]]),
      unions: unions([["u1", "henry7", "york"], ["u2", "catherine", "henry8"], ["u3", "henry8", "anne"]]),
    },
    en: {
      title: "The House Of Tudor", me: "elizabeth1",
      people: people([["henry7", "Henry VII", "m", 1457, 1509, null, "1485–1509"], ["york", "Elizabeth Of York", "f", 1466, 1503], ["arthur", "Arthur", "m", 1486, 1502, "u1"], ["margaret", "Margaret", "f", 1489, 1541, "u1"], ["catherine", "Catherine Of Aragon", "f", 1485, 1536], ["henry8", "Henry VIII", "m", 1491, 1547, "u1", "1509–1547"], ["anne", "Anne Boleyn", "f", null, 1536], ["mary1", "Mary I", "f", 1516, 1558, "u2", "1553–1558"], ["elizabeth1", "Elizabeth I", "f", 1533, 1603, "u3", "1558–1603"]]),
      unions: unions([["u1", "henry7", "york"], ["u2", "catherine", "henry8"], ["u3", "henry8", "anne"]]),
    },
  },
};
