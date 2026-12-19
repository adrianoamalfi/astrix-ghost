module.exports = {
  plugins: [
    require('postcss-import')(),
    // Resolve @custom-media (theme/breakpoints.css) after imports are inlined,
    // before cssnano runs. Keeps every breakpoint value in one place.
    require('postcss-custom-media')(),
    require('cssnano')({
      // Preserve calculations, font values and colors inside light-dark() and color-mix().
      disable: ['calc', 'minifyFontValues', 'colormin'],
    }),
  ],
};
