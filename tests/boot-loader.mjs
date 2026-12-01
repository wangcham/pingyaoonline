// Chain after a loader providing the project's exact Three.js version.
export async function resolve(specifier,context,next){
  if(specifier==='street-avatar-loader')return {url:new URL('../dist/vendor/loaders/GLTFLoader.js',import.meta.url).href,shortCircuit:true};
  if(specifier==='three'&&!context.parentURL?.endsWith('/three-headless.mjs'))return {url:new URL('./three-headless.mjs',import.meta.url).href,shortCircuit:true};
  return next(specifier,context);
}
