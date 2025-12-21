// Script de prueba de carga simultánea
// Instala primero: npm install puppeteer

import puppeteer from 'puppeteer';

async function testSimultaneousRequests() {
  const exchangeLink = process.argv[2]; // Pasa el link como argumento
  
  if (!exchangeLink) {
    console.log('Uso: node test-simultaneous.js "https://tu-app.vercel.app?session=xxx"');
    process.exit(1);
  }

  console.log('🧪 Iniciando prueba de peticiones simultáneas...');
  console.log(`📡 Link de intercambio: ${exchangeLink}`);

  try {
    // Abrir múltiples navegadores con timeout aumentado
    const browsers = await Promise.all([
      puppeteer.launch({ 
        headless: false,
        protocolTimeout: 180000 
      }),
      puppeteer.launch({ 
        headless: false,
        protocolTimeout: 180000 
      }),
      puppeteer.launch({ 
        headless: false,
        protocolTimeout: 180000 
      }),
      puppeteer.launch({ 
        headless: false,
        protocolTimeout: 180000 
      }),
    ]);

    console.log('✅ 4 navegadores abiertos');

    // Abrir página en cada navegador
    const pages = await Promise.all(
      browsers.map((browser) => browser.newPage())
    );

    console.log('📖 Navegando a la página...');
    await Promise.all(pages.map((page) => page.goto(exchangeLink, { 
      waitUntil: 'domcontentloaded',
      timeout: 60000
    })));

    // Esperar a que cargue la página
    await new Promise((resolve) => setTimeout(resolve, 3000));

    const participantNames = ['Luis', 'Jorge', 'Itzel', 'Ana'];

    console.log('👤 Seleccionando participantes...');
    
    // Seleccionar un participante diferente en cada pestaña
    for (let i = 0; i < pages.length; i++) {
      const page = pages[i];
      const participantName = participantNames[i];

      await page.evaluate((name) => {
        const select = document.querySelector('select');
        if (select) {
          select.value = name;
          select.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }, participantName);

      console.log(`✅ Pestaña ${i + 1}: ${participantName} seleccionado`);
    }

    // Esperar un poco
    await new Promise((resolve) => setTimeout(resolve, 2000));

    console.log('🎲 Haciendo clic en "¡Descubrir!" simultáneamente...');

    // Hacer clic en el botón al mismo tiempo en todas las pestañas
    await Promise.all(
      pages.map((page) =>
        page.evaluate(() => {
          const buttons = document.querySelectorAll('button');
          const discoverButton = Array.from(buttons).find(
            (btn) => btn.textContent.includes('Descubrir')
          );
          if (discoverButton) {
            discoverButton.click();
          }
        })
      )
    );

    console.log('⏳ Esperando resultados (5 segundos)...');
    await new Promise((resolve) => setTimeout(resolve, 5000));

    // Obtener los resultados
    console.log('\n📊 RESULTADOS:');
    const results = await Promise.all(
      pages.map((page, index) =>
        page.evaluate(() => {
          const nameText = document.querySelector('p')?.textContent || '';
          const giftText = Array.from(document.querySelectorAll('*'))
            .find((el) => el.textContent.match(/^[A-Z][a-z]+$/))
            ?.textContent || 'No asignado';
          return { name: nameText, gift: giftText };
        }).then((result) => ({
          pestaña: index + 1,
          participante: participantNames[index],
          ...result,
        }))
      )
    );

    results.forEach((result) => {
      console.log(
        `Pestaña ${result.pestaña} (${result.participante}): Regala a → ${result.gift}`
      );
    });

    // Verificar duplicados
    const gifts = results.map((r) => r.gift);
    const duplicates = gifts.filter((gift, i) => gifts.indexOf(gift) !== i);

    if (duplicates.length > 0) {
      console.log(`\n❌ ERROR: Hay duplicados: ${[...new Set(duplicates)].join(', ')}`);
    } else {
      console.log('\n✅ ÉXITO: Todos reciben diferentes regalos');
    }

    // Cerrar navegadores
    await Promise.all(browsers.map((browser) => browser.close()));
    console.log('\n✅ Prueba completada');
  } catch (error) {
    console.error('❌ Error en la prueba:', error);
    process.exit(1);
  }
}

testSimultaneousRequests();
