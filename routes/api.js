'use strict';

const Translator = require('../components/translator.js');

module.exports = function (app) {
  
  const translator = new Translator();

  app.route('/api/translate')
    .post((req, res) => {
      const { text, locale } = req.body;
      
      // Validar campos requeridos
      if (text === undefined || !locale) {
        return res.json({ error: 'Required field(s) missing' });
      }
      
      // Validar texto vacío
      if (text === '') {
        return res.json({ error: 'No text to translate' });
      }
      
      // Validar locale
      if (locale !== 'american-to-british' && locale !== 'british-to-american') {
        return res.json({ error: 'Invalid value for locale field' });
      }
      
      // Realizar traducción
      const result = translator.translate(text, locale);
      
      return res.json(result);
    });
};
