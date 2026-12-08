/* Start after parsing, and retain a small public diagnostic for delivery checks.
   The cache version follows this script through the entire module graph. */
(() => {
  const source = document.currentScript?.src;
  if (!source) return;
  const entry = new URL('flagship.js?v=8cc99919ddb6576f', source);
  entry.search = new URL(source).search;
  const start = () => {
    document.body.dataset.motionLoader = 'loading';
    import(entry.href).then(() => {
      document.body.dataset.motionLoader = document.body.dataset.motionEdition ? 'ready' : 'inactive';
    }).catch(error => {
      document.body.dataset.motionLoader = 'failed';
      document.body.dataset.motionError = String(error.message).slice(0, 220);
      console.warn('The motion layer could not start. The complete site remains available.', error);
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true});
  else start();
})();
