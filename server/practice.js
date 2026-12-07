const phoneBook = new Map();

phoneBook.set("ravi", "9999");      // add or update an entry
phoneBook.set("amit", "8888");

console.log(phoneBook.get("ravi")); // 9999  (look up by key)
console.log(phoneBook.has("amit")); // true  (does this key exist?)
console.log(phoneBook.has("sita")); // false

phoneBook.delete("amit");           // remove an entry
console.log(phoneBook.size);        // 1  (how many entries)