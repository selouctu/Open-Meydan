/* Shared SVG definitions for the pixel crowd. Call Avatar.defs() once per page. */
(function (g) {
  'use strict';
  // Game Boy filter: brightness mapped onto the four original greens
  function defs() {
    return '<svg width="0" height="0" class="defs" aria-hidden="true"><filter id="gb" color-interpolation-filters="sRGB">' +
      '<feColorMatrix type="matrix" values=".3 .59 .11 0 0 .3 .59 .11 0 0 .3 .59 .11 0 0 0 0 0 1 0"/>' +
      '<feComponentTransfer><feFuncR type="discrete" tableValues=".059 .188 .545 .78"/><feFuncG type="discrete" tableValues=".22 .384 .675 .86"/>' +
      '<feFuncB type="discrete" tableValues=".059 .188 .059 .55"/></feComponentTransfer></filter></svg>';
  }
  g.Avatar = { defs: defs };
})(typeof window !== 'undefined' ? window : globalThis);
