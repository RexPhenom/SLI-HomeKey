/* Never print "null", "undefined" or "false" on a page: append and prepend skip empty values. */
(function () {
  ["append", "prepend"].forEach(function (m) {
    [Element.prototype, DocumentFragment.prototype].forEach(function (P) {
      var o = P[m];
      P[m] = function () { return o.apply(this, Array.prototype.slice.call(arguments).filter(function (x) { return x !== null && x !== undefined && x !== false; })); };
    });
  });
})();
