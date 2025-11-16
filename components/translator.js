const americanOnly = require('./american-only.js');
const americanToBritishSpelling = require('./american-to-british-spelling.js');
const americanToBritishTitles = require("./american-to-british-titles.js")
const britishOnly = require('./british-only.js')

class Translator {
  
  constructor() {
    this.americanToBritish = {
      ...americanOnly,
      ...americanToBritishSpelling
    };
    
    // Para britishToAmerican, necesitamos manejar casos especiales
    // Primero invertimos americanOnly y americanToBritishSpelling
    const reversedAmericanOnly = this.reverseObject(americanOnly);
    const reversedSpelling = this.reverseObject(americanToBritishSpelling);
    
    // Luego combinamos, dando prioridad al spelling y casos especiales
    this.britishToAmerican = {
      ...reversedAmericanOnly,
      ...britishOnly,
      ...reversedSpelling,
      // Caso especial: forzar paracetamol -> acetaminophen
      'paracetamol': 'acetaminophen'
    };
    
    this.americanToBritishTitles = americanToBritishTitles;
    this.britishToAmericanTitles = this.reverseObject(americanToBritishTitles);
  }
  
  reverseObject(obj) {
    return Object.keys(obj).reduce((ret, key) => {
      ret[obj[key]] = key;
      return ret;
    }, {});
  }
  
  translate(text, locale) {
    if (!text && text !== '') {
      return { error: 'Required field(s) missing' };
    }
    
    if (text === '') {
      return { error: 'No text to translate' };
    }
    
    if (locale !== 'american-to-british' && locale !== 'british-to-american') {
      return { error: 'Invalid value for locale field' };
    }
    
    const dictionary = locale === 'american-to-british' 
      ? this.americanToBritish 
      : this.britishToAmerican;
      
    const titles = locale === 'american-to-british'
      ? this.americanToBritishTitles
      : this.britishToAmericanTitles;
    
    let translation = text;
    const translations = [];
    
    // Traducir títulos
    Object.keys(titles).forEach(title => {
      const regex = new RegExp(`\\b${this.escapeRegex(title)}(?=\\s)`, 'gi');
      translation = translation.replace(regex, (match) => {
        const replacement = titles[title.toLowerCase()];
        const capitalizedReplacement = match[0] === match[0].toUpperCase()
          ? replacement.charAt(0).toUpperCase() + replacement.slice(1)
          : replacement;
        translations.push({ original: match, translated: capitalizedReplacement });
        return `<span class="highlight">${capitalizedReplacement}</span>`;
      });
    });
    
    // Traducir términos compuestos (ordenados por longitud, más largos primero)
    const sortedTerms = Object.keys(dictionary).sort((a, b) => b.length - a.length);
    
    sortedTerms.forEach(term => {
      const regex = new RegExp(`\\b${this.escapeRegex(term)}\\b`, 'gi');
      translation = translation.replace(regex, (match) => {
        // Evitar reemplazar dentro de spans ya traducidos
        const beforeMatch = translation.substring(0, translation.indexOf(match));
        const openSpans = (beforeMatch.match(/<span class="highlight">/g) || []).length;
        const closeSpans = (beforeMatch.match(/<\/span>/g) || []).length;
        
        if (openSpans > closeSpans) {
          return match; // Ya está dentro de un span
        }
        
        const replacement = dictionary[term.toLowerCase()];
        // No capitalizar automáticamente, usar el término como está en el diccionario
        translations.push({ original: match, translated: replacement });
        return `<span class="highlight">${replacement}</span>`;
      });
    });
    
    // Traducir formato de hora
    if (locale === 'american-to-british') {
      // Americano usa : (ejemplo 10:30) -> Británico usa . (ejemplo 10.30)
      const timeRegex = /\b(\d{1,2}):(\d{2})\b/g;
      translation = translation.replace(timeRegex, (match, hours, minutes) => {
        translations.push({ original: match, translated: `${hours}.${minutes}` });
        return `<span class="highlight">${hours}.${minutes}</span>`;
      });
    } else {
      // Británico usa . (ejemplo 10.30) -> Americano usa : (ejemplo 10:30)
      const timeRegex = /\b(\d{1,2})\.(\d{2})\b/g;
      translation = translation.replace(timeRegex, (match, hours, minutes) => {
        translations.push({ original: match, translated: `${hours}:${minutes}` });
        return `<span class="highlight">${hours}:${minutes}</span>`;
      });
    }
    
    // Si no hubo traducciones, retornar mensaje
    if (translations.length === 0) {
      return {
        text,
        translation: "Everything looks good to me!"
      };
    }
    
    return {
      text,
      translation
    };
  }
  
  escapeRegex(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}

module.exports = Translator;