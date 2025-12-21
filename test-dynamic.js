// Script flexible para cualquier número de participantes
import puppeteer from 'puppeteer';

async function testDynamicParticipants() {
  const exchangeLink = process.argv[2];
  
  if (!exchangeLink) {
    console.log('Uso: node test-dynamic.js "https://tu-app.vercel.app?session=xxx"');
    process.exit(1);
  }

  console.log('🧪 Iniciando prueba dinámica...');
  console.log(`📡 Link: ${exchangeLink}`);

  try {
    // Abrir un navegador temporal para detectar participantes
    const tempBrowser = await puppeteer.launch({ 
      headless: true,
      protocolTimeout: 180000 
    });
    const tempPage = await tempBrowser.newPage();
    
    console.log('🔍 Detectando participantes...');
    await tempPage.goto(exchangeLink, { 
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });
    
    await new Promise((resolve) => setTimeout(resolve, 2000));

    const participants = await tempPage.evaluate(() => {
      const select = document.querySelector('select');
      if (!select) return [];
      return Array.from(select.options)
        .map(opt => opt.value)
        .filter(val => val && val !== '');
    });

    await tempBrowser.close();

    console.log(`✅ Encontrados ${participants.length} participantes: ${participants.join(', ')}`);

    if (participants.length < 2) {
      console.error('❌ Necesitas al menos 2 participantes');
      process.exit(1);
    }

    // Crear navegadores (máx 5 para no saturar)
    const numBrowsers = Math.min(participants.length, 5);
    console.log(`\n🌐 Abriendo ${numBrowsers} navegadores...`);

    const browsers = [];
    for (let i = 0; i < numBrowsers; i++) {
      const browser = await puppeteer.launch({ 
        headless: false,
        protocolTimeout: 180000 
      });
      browsers.push(browser);
    }

    console.log('✅ Navegadores abiertos');

    // Crear páginas
    const pages = [];
    for (let i = 0; i < participants.length; i++) {
      const browserIndex = i % numBrowsers;
      const page = await browsers[browserIndex].newPage();
      pages.push(page);
    }

    console.log(`📖 Navegando ${participants.length} pestañas a la página...`);
    await Promise.all(pages.map((page) => page.goto(exchangeLink, { 
      waitUntil: 'domcontentloaded',
      timeout: 60000
    })));

    await new Promise((resolve) => setTimeout(resolve, 3000));

    // Cada usuario selecciona al siguiente en la lista (rotativo)
    console.log(`\n👤 Seleccionando participantes (cada uno diferente a sí mismo)...`);

    await Promise.all(
      pages.map((page, index) => {
        // Usuario en índice i selecciona al índice (i+1) % total
        const targetIndex = (index + 1) % participants.length;
        const selected = participants[targetIndex];
        const from = participants[index];
        
        console.log(`  → Usuario ${index + 1} (${from}): selecciona a ${selected}`);
        
        return page.evaluate((name) => {
          const select = document.querySelector('select');
          if (select) {
            select.value = name;
            select.dispatchEvent(new Event('change', { bubbles: true }));
            return true;
          }
          return false;
        }, selected);
      })
    );

    console.log('\n⏳ Esperando 2 segundos...');
    await new Promise((resolve) => setTimeout(resolve, 2000));

    console.log('🎲 Haciendo clic en "¡Descubrir!" simultáneamente en TODAS las pestañas...');

    const clickResults = await Promise.all(
      pages.map((page) =>
        page.evaluate(() => {
          const buttons = document.querySelectorAll('button');
          const discoverButton = Array.from(buttons).find((btn) =>
            btn.textContent.toLowerCase().includes('descubrir')
          );
          if (discoverButton) {
            discoverButton.click();
            return true;
          }
          return false;
        })
      )
    );

    const successfulClicks = clickResults.filter(c => c).length;
    console.log(`✅ ${successfulClicks}/${participants.length} clickearon exitosamente`);

    console.log(`\n⏳ Esperando 8 segundos para recolectar resultados...`);
    await new Promise((resolve) => setTimeout(resolve, 8000));

    console.log('\n📊 RESULTADOS:');
    const results = [];
    
    for (let i = 0; i < pages.length; i++) {
      const from = participants[i];
      
      // Intentar encontrar el resultado de múltiples formas
      const assignedTo = await pages[i].evaluate(() => {
        // Buscar en todo el contenido de texto
        const allText = document.body.innerText;
        
        // Método 1: Buscar "Regala a → Nombre"
        let match = allText.match(/Regala a →\s*(\w+)/i);
        if (match) return match[1];
        
        // Método 2: Buscar después de "Tu regalo"
        match = allText.match(/Tu regalo para[:\s]+(\w+)/i);
        if (match) return match[1];
        
        // Método 3: Buscar elemento específico por clase o atributo
        const elements = document.querySelectorAll('[class*="recipient"], [class*="assigned"], [class*="gift"]');
        for (let el of elements) {
          if (el.textContent && el.textContent.length < 20) {
            const text = el.textContent.trim();
            if (/^[A-Z][a-z]+$/.test(text)) return text;
          }
        }
        
        // Método 4: Último recurso - buscar cualquier nombre de participante
        const participantNames = ['Jorge', 'Luna', 'Luis', 'Nemrod', 'Flavio', 'Kiabeth', 'Itzel', 'Aidee', 'Ashley', 'Viridiana', 'Camila'];
        for (let name of participantNames) {
          if (allText.includes(name) && !allText.match(new RegExp(`seleccionar.*${name}`))) {
            // Encontrado pero no en "selecciona"
            return name;
          }
        }
        
        return 'No asignado';
      });
      
      results.push({ from, to: assignedTo });
      console.log(`${i + 1}. ${from.padEnd(12)} → ${assignedTo}`);
    }

    // Validaciones
    console.log('\n📈 VALIDACIONES:');
    
    const assigned = results.filter(r => r.to !== 'No asignado');
    console.log(`✅ Asignados: ${assigned.length}/${participants.length}`);

    // Auto-asignaciones
    const selfAssignments = results.filter(r => r.from === r.to && r.to !== 'No asignado');
    if (selfAssignments.length > 0) {
      console.log(`❌ Autoasignaciones: ${selfAssignments.map(r => r.from).join(', ')}`);
    } else {
      console.log('✅ Sin autoasignaciones');
    }

    // Duplicados
    const recipients = assigned.map(r => r.to);
    const uniqueRecipients = new Set(recipients);
    const duplicates = recipients.filter((r, i) => recipients.indexOf(r) !== i);

    if (duplicates.length > 0) {
      const uniqueDuplicates = [...new Set(duplicates)];
      console.log(`❌ Duplicados detectados: ${uniqueDuplicates.join(', ')}`);
      uniqueDuplicates.forEach(dup => {
        const count = recipients.filter(r => r === dup).length;
        console.log(`   → ${dup} recibe ${count} regalos`);
      });
    } else {
      console.log('✅ Sin duplicados');
    }

    // Resumen final
    console.log('\n🎉 RESUMEN FINAL:');
    if (assigned.length === participants.length && selfAssignments.length === 0 && duplicates.length === 0) {
      console.log('✅ ÉXITO TOTAL: Todos asignados, sin problemas');
    } else {
      console.log('⚠️  Hay problemas por resolver');
    }

    // Cerrar navegadores
    await Promise.all(browsers.map((b) => b.close()));
    console.log('\n✅ Prueba completada');
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

testDynamicParticipants();
