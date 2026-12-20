/** emoji-toolkit (JoyPixels) no trae tipos; solo usamos shortnameToUnicode. */
declare module 'emoji-toolkit' {
  const joypixels: { shortnameToUnicode(text: string): string };
  export default joypixels;
}
