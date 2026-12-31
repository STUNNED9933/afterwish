// (2.111.4) a Warrior, an Assassin: the word in front of a name, by its first letter. "Become a Assassin" stood on a button.
export const an = (name) => `${/^[aeiou]/i.test(String(name).replace(/^<[^>]*>/, '')) ? 'an' : 'a'} ${name}`;
