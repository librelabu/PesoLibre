/** Pictures are put into the script as text. */
declare module '*.svg' {
  const text: string;
  export default text;
}
