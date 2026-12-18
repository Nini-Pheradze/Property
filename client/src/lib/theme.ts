export const THEME_KEY = 'property_theme';
export type Theme = 'light' | 'dark';

/** <head>-ში: მუქი თემა გვერდის გამოჩენამდე ჩაირთოს, რომ თეთრი "ციმციმი" არ იყოს */
export const THEME_SCRIPT = `try{if(localStorage.getItem('${THEME_KEY}')==='dark')document.documentElement.classList.add('dark')}catch(e){}`;
