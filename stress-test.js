// Script para probar con muchos usuarios simultáneos
// npm install puppeteer

import puppeteer from 'puppeteer';

async function stressTest() {
  const exchangeLink = process.argv[2];
  const numUsers = parseInt(process.argv[3]) || 10; // Número de usuarios simultáneos

  if (!exchangeLink) {
    console.log('Uso: node stress-test.js "https://tu-app?session=xxx" [numUsers]');
    process.exit(1);
  }

  console.log(`🔥 Iniciando stress test con ${numUsers} usuarios simultáneos`);

  try {
    const startTime = Date.now();

    // Crear arrays para usuarios
    const browsers = [];
    const pages = [];
    const results = [];

    // Crear múltiples navegadores con protocolo timeout mayor
    const maxBrowsers = Math.min(numUsers, 3);
    for (let i = 0; i < maxBrowsers; i++) {
      const browser = await puppeteer.launch({ 
        headless: true,
        protocolTimeout: 180000  // 180 segundos para comandos del protocolo
      });
      browsers.push(browser);
    }

    console.log(`✅ ${maxBrowsers} navegadores abiertos`);

    // Distribuir usuarios entre navegadores
    for (let i = 0; i < numUsers; i++) {
      const browserIndex = i % maxBrowsers;
      const page = await browsers[browserIndex].newPage();
      pages.push({ page, browserIndex, userId: i });
    }

    console.log(`📖 Navegando a la página (${numUsers} pestañas)...`);
    
    // Navegar a la página con timeout aumentado y espera menos estricta
    await Promise.all(
      pages.map(({ page }) =>
        page.goto(exchangeLink, { 
          waitUntil: 'domcontentloaded',  // Más rápido que networkidle2
          timeout: 60000  // 60 segundos en lugar de 30
        })
      )
    );

    await new Promise((resolve) => setTimeout(resolve, 2000));

    console.log('🎯 Seleccionando participantes simultáneamente...');

    // Seleccionar participantes
    console.log('📝 Detectando participantes disponibles...');
    
    // Obtener los participantes reales del primer navegador
    const availableParticipants = await pages[0].page.evaluate(() => {
      const select = document.querySelector('select');
      if (!select) return [];
      return Array.from(select.options)
        .map(opt => opt.value)
        .filter(val => val && val !== '');
    });

    console.log(`✅ Participantes detectados: ${availableParticipants.join(', ')}`);

    if (availableParticipants.length === 0) {
      console.error('❌ No se encontraron participantes. ¿Está correctamente cargada la página?');
      process.exit(1);
    }
    
    await Promise.all(
      pages.map(({ page }, index) => {
        const participant = availableParticipants[index % availableParticipants.length];
        console.log(`  → Usuario ${index + 1} seleccionará: ${participant}`);
        return page.evaluate((name) => {
          const select = document.querySelector('select');
          if (select) {
            select.value = name;
            select.dispatchEvent(new Event('change', { bubbles: true }));
            return true;
          }
          return false;
        }, participant);
      })
    );

    console.log('⏳ Esperando 2 segundos...');
    await new Promise((resolve) => setTimeout(resolve, 2000));

    console.log('🎲 Haciendo clic en descubrir (todos simultáneamente)...');

    // Hacer clic simultáneamente
    const clickResults = await Promise.all(
      pages.map(({ page, userId }) =>
        page.evaluate(() => {
          // Buscar el botón con texto "Descubrir" o "¡Descubrir!"
          const buttons = document.querySelectorAll('button');
          const discoverButton = Array.from(buttons).find((btn) => {
            const text = btn.textContent.toLowerCase();
            return text.includes('descubrir');
          });
          if (discoverButton) {
            discoverButton.click();
            return true;
          }
          return false;
        }).then((clicked) => ({
          userId,
          clicked,
        }))
      )
    );

    const successfulClicks = clickResults.filter((r) => r.clicked).length;
    console.log(`✅ ${successfulClicks}/${numUsers} clickearon exitosamente`);

    if (successfulClicks === 0) {
      console.error('⚠️  No se encontró el botón "Descubrir". Revisa el selector HTML.');
    }

    console.log('⏳ Esperando 3 segundos para obtener resultados...');
    await new Promise((resolve) => setTimeout(resolve, 3000));

    console.log('\n📊 RECOPILANDO RESULTADOS:');

    // Obtener resultados
    for (let i = 0; i < pages.length; i++) {
      const { page, userId } = pages[i];
      const assignedTo = await page.evaluate(() => {
        const giftText = Array.from(document.querySelectorAll('p, div'))
          .reverse()
          .find((el) => {
            const text = el.textContent.trim();
            return text.length > 0 && text.length < 20 && /^[A-Z]/.test(text);
          })
          ?.textContent.trim();
        return giftText || 'No asignado';
      });

      results.push({
        userId,
        assignedTo,
      });
      console.log(`Usuario ${i + 1}: Regala a → ${assignedTo}`);
    }

    // Verificar duplicados
    const assignedPeople = results.map((r) => r.assignedTo);
    const duplicates = assignedPeople.filter((person, i) => 
      person !== 'No asignado' && assignedPeople.indexOf(person) !== i
    );

    console.log('\n📈 ANÁLISIS:');
    console.log(`Total de usuarios: ${numUsers}`);
    console.log(`Asignaciones exitosas: ${results.filter(r => r.assignedTo !== 'No asignado').length}`);
    
    if (duplicates.length > 0) {
      console.log(`\n❌ DUPLICADOS ENCONTRADOS: ${[...new Set(duplicates)].join(', ')}`);
      console.log('⚠️  Hay personas que reciben más de un regalo');
    } else {
      console.log('\n✅ SIN DUPLICADOS: Todos reciben exactamente un regalo');
    }

    const endTime = Date.now();
    const duration = (endTime - startTime) / 1000;
    console.log(`⏱️  Tiempo total: ${duration.toFixed(2)}s`);

    // Cerrar navegadores
    await Promise.all(browsers.map((b) => b.close()));
    console.log('\n✅ Stress test completado');
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

stressTest();
