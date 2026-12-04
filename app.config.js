// app.json'daki ayarları kullanır; yalnızca web sitesi bir alt klasörde (ör. GitHub Pages: /glowr)
// yayınlanacaksa adres önekini ekler. Yerelde ve mobilde GLOWR_BASE_URL boş kalır.
module.exports = ({ config }) => ({
  ...config,
  experiments: {
    ...config.experiments,
    ...(process.env.GLOWR_BASE_URL ? { baseUrl: process.env.GLOWR_BASE_URL } : null),
  },
});
