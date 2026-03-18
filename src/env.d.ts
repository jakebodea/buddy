declare module "*.html?url" {
  const url: string;
  export default url;
}

declare module "*.ts?script" {
  const file: string;
  export default file;
}

declare module "*.tsx?script" {
  const file: string;
  export default file;
}

declare module "*.css?inline" {
  const css: string;
  export default css;
}
