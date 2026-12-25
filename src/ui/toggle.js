// (2.61.1) classList.toggle(name, undefined) does not mean "off": the browser flips the class at every call. A locked passive's "Lv 52" blinked between two looks sixty times a second for
// want of a `!!`. Asked with a second value, whatever it is, the class now follows that value.
if (typeof DOMTokenList !== 'undefined') {
  const flip = DOMTokenList.prototype.toggle;
  DOMTokenList.prototype.toggle = function toggle(name, ...on) { return on.length ? flip.call(this, name, !!on[0]) : flip.call(this, name); };
}
