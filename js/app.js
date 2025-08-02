// Autorregistro de Insomnio - JavaScript
console.log('🚀 app.js cargado correctamente');

document.addEventListener('DOMContentLoaded', () => {
    console.log('✅ DOM cargado, iniciando aplicación');
    // Check if external libraries loaded successfully
    function checkLibraries() {
        const missingLibs = [];
        if (typeof html2canvas === 'undefined') {
            missingLibs.push('html2canvas');
        }
        if (typeof window.jspdf === 'undefined') {
            missingLibs.push('jsPDF');
        }

        if (missingLibs.length > 0) {
            console.warn('Missing libraries:', missingLibs);
            const warningMsg = document.createElement('div');
            warningMsg.style.cssText = 'background: #fff3cd; border: 1px solid #ffeaa7; color: #856404; padding: 10px; margin: 10px 0; border-radius: 5px; text-align: center;';
            warningMsg.innerHTML = `⚠️ Advertencia: No se pudieron cargar algunas librerías (${missingLibs.join(', ')}). La exportación a PDF podría no funcionar correctamente.`;
            document.querySelector('.container').insertBefore(warningMsg, document.querySelector('.container').firstChild);
        }
    }

    // Check libraries after a short delay to allow them to load
    setTimeout(checkLibraries, 1000);
    
    // Theme switcher functionality
    const themeSwitcher = document.getElementById('themeSwitcher');
    console.log('🎨 Theme switcher encontrado:', themeSwitcher);
    
    if (themeSwitcher) {
        const currentTheme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', currentTheme);
        themeSwitcher.textContent = currentTheme === 'light' ? '🌙' : '☀️';

        themeSwitcher.addEventListener('click', () => {
        console.log('🎨 Theme switcher clickeado');
        let theme = document.documentElement.getAttribute('data-theme');
        if (theme === 'light') {
            theme = 'dark';
            themeSwitcher.textContent = '☀️';
        } else {
            theme = 'light';
            themeSwitcher.textContent = '🌙';
        }
            document.documentElement.setAttribute('data-theme', theme);
            localStorage.setItem('theme', theme);
        });
    } else {
        console.error('❌ Theme switcher element not found');
    }

    // Recommendations toggle functionality
    const toggleRecomendacionesBtn = document.getElementById('toggleRecomendaciones');
    const recomendacionesContent = document.getElementById('recomendacionesContent');
    console.log('📋 Botón recomendaciones encontrado:', toggleRecomendacionesBtn);
    console.log('📋 Contenido recomendaciones encontrado:', recomendacionesContent);
    
    if (toggleRecomendacionesBtn && recomendacionesContent) {
        toggleRecomendacionesBtn.addEventListener('click', () => {
        console.log('📋 Botón recomendaciones clickeado');
            const isOpen = recomendacionesContent.classList.toggle('open');
            toggleRecomendacionesBtn.setAttribute('aria-expanded', isOpen.toString());
            recomendacionesContent.setAttribute('aria-hidden', (!isOpen).toString());
        });
    } else {
        console.error('❌ Recommendations toggle elements not found');
    }

    // DOM elements
    const insomniaForm = document.getElementById('insomniaForm');
    const submitBtn = document.getElementById('submitBtn');
    const clearFormBtn = document.getElementById('clearFormBtn');
    const editingRegistroIdInput = document.getElementById('editingRegistroId');
    const registrosGuardadosContainer = document.getElementById('registrosGuardadosContainer');
    const exportarTodosConPreviewBtn = document.getElementById('exportarTodosConPreviewBtn');

    const pdfPreviewModal = document.getElementById('pdfPreviewModal');
    const pdfPreviewArea = document.getElementById('pdfPreviewArea');
    const closePreviewModalBtn = document.getElementById('closePreviewModalBtn');
    const closePreviewModalFooterBtn = document.getElementById('closePreviewModalFooterBtn');
    const downloadPdfActualBtn = document.getElementById('downloadPdfActualBtn');

    // Safe initialization of registros
    let registros = [];
    try {
        const storedRegistros = safeLocalStorageGet('insomniaRegistros');
        registros = storedRegistros ? JSON.parse(storedRegistros) : [];
    } catch (error) {
        console.error('Error parsing stored registros:', error);
        registros = [];
    }

    let currentRegistroForPdf = null;
    let allRegistrosForPdf = false;

    // Initialize form with current date
    const fechaInput = document.getElementById('fecha');
    if (!fechaInput.value) {
        const today = new Date().toISOString().split('T')[0];
        fechaInput.value = today;
    }

    // Initialize name input with saved value
    const nombreInput = document.getElementById('nombre');
    const savedName = safeLocalStorageGet('userName');
    if (savedName) {
        nombreInput.value = savedName;
    }
    nombreInput.addEventListener('change', (e) => {
        safeLocalStorageSet('userName', e.target.value);
    });

    // Helper function to sanitize HTML content
    function sanitizeHTML(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // Helper function to safely save to localStorage
    function safeLocalStorageSet(key, value) {
        try {
            localStorage.setItem(key, value);
            return true;
        } catch (error) {
            console.error('Error saving to localStorage:', error);
            alert('Error al guardar los datos. Es posible que el almacenamiento esté lleno.');
            return false;
        }
    }

    // Helper function to safely get from localStorage
    function safeLocalStorageGet(key, defaultValue = null) {
        try {
            return localStorage.getItem(key) || defaultValue;
        } catch (error) {
            console.error('Error reading from localStorage:', error);
            return defaultValue;
        }
    }

    // Validation functions
    function validateRegistroData(data) {
        const errors = [];

        if (!data.nombre || data.nombre.trim().length === 0) {
            errors.push('El nombre es obligatorio');
        }

        if (!data.fecha) {
            errors.push('La fecha es obligatoria');
        }

        if (data.calidadSueno && (data.calidadSueno < 1 || data.calidadSueno > 5)) {
            errors.push('La calidad del sueño debe estar entre 1 y 5');
        }

        if (data.efectividadIntervencion && (data.efectividadIntervencion < 1 || data.efectividadIntervencion > 5)) {
            errors.push('La efectividad de la intervención debe estar entre 1 y 5');
        }

        return errors;
    }

    // Reset form and editing state
    function resetFormAndEditingState() {
        insomniaForm.reset();
        editingRegistroIdInput.value = '';
        submitBtn.textContent = 'Guardar Registro';
        const today = new Date().toISOString().split('T')[0];
        fechaInput.value = today;
        nombreInput.value = safeLocalStorageGet('userName') || '';
        insomniaForm.scrollIntoView({ behavior: 'smooth' });
    }

    clearFormBtn.addEventListener('click', resetFormAndEditingState);

    let sortedRegistros = []; // Cache for sorted registros

    // Flag to track if event listener is already attached
    let eventListenerAttached = false;

    // Render registros function
    const renderRegistros = () => {
        // Clear existing content
        registrosGuardadosContainer.innerHTML = '';

        if (registros.length === 0) {
            registrosGuardadosContainer.innerHTML = '<p>Aún no hay registros guardados.</p>';
            exportarTodosConPreviewBtn.style.display = 'none';
            return;
        }

        exportarTodosConPreviewBtn.style.display = 'inline-block';

        // Only sort if registros changed
        sortedRegistros = [...registros].sort((a, b) => new Date(b.fecha) - new Date(a.fecha) || b.id - a.id);

        sortedRegistros.forEach((registro) => {
            const div = document.createElement('div');
            div.classList.add('registro-item');

            const displayDate = new Date(registro.fecha).toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' });

            // Sanitize user input to prevent XSS
            const sanitizedName = sanitizeHTML(registro.nombre || 'N/A');
            const sanitizedCalidad = sanitizeHTML(registro.calidadSueno || 'N/A');

            div.innerHTML = `
                <div class="registro-item-header">
                    <h4>Registro del ${displayDate} (Nombre: ${sanitizedName})</h4>
                    <p><strong>Calidad del sueño:</strong> ${sanitizedCalidad} / 5</p>
                </div>
                <div class="registro-item-actions">
                    <button class="button load-registro" data-id="${registro.id}" aria-label="Cargar registro para editar">Cargar/Editar</button>
                    <button class="button export-single-preview" data-id="${registro.id}" aria-label="Previsualizar y exportar registro a PDF">Previsualizar/Exportar PDF</button>
                    <button class="button danger delete-registro" data-id="${registro.id}" aria-label="Eliminar registro permanentemente">Eliminar</button>
                </div>
            `;
            registrosGuardadosContainer.appendChild(div);
        });

        // Add event listener only once using event delegation
        if (!eventListenerAttached) {
            registrosGuardadosContainer.addEventListener('click', handleRegistroActions);
            eventListenerAttached = true;
        }
    };

    // Event delegation handler for registro actions
    function handleRegistroActions(e) {
        const target = e.target;
        const registroId = target.dataset.id;

        if (!registroId) return;

        if (target.classList.contains('load-registro')) {
            const registroACargar = registros.find(r => r.id.toString() === registroId);
            if (registroACargar) {
                cargarRegistroEnFormulario(registroACargar);
            }
        } else if (target.classList.contains('export-single-preview')) {
            const registroAExportar = registros.find(r => r.id.toString() === registroId);
            if (registroAExportar) {
                currentRegistroForPdf = registroAExportar;
                allRegistrosForPdf = false;
                showPdfPreview([registroAExportar]);
            }
        } else if (target.classList.contains('delete-registro')) {
            if (confirm('¿Estás seguro de que quieres eliminar este registro?')) {
                registros = registros.filter(r => r.id.toString() !== registroId);
                if (safeLocalStorageSet('insomniaRegistros', JSON.stringify(registros))) {
                    renderRegistros();
                }
            }
        }
    }

    // Load registro into form for editing
    function cargarRegistroEnFormulario(registro) {
        resetFormAndEditingState();
        editingRegistroIdInput.value = registro.id;
        submitBtn.textContent = 'Actualizar Registro';

        for (const key in registro) {
            if (insomniaForm.elements[key]) {
                const element = insomniaForm.elements[key];
                if (element.type === 'checkbox') {
                    element.checked = registro[key];
                } else {
                    element.value = registro[key];
                }
            }
        }
        insomniaForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // Form submission handler
    insomniaForm.addEventListener('submit', (e) => {
        e.preventDefault();

        try {
            const formData = new FormData(insomniaForm);
            const currentRegistroData = {};

            for (let [key, value] of formData.entries()) {
                if (insomniaForm.elements[key].type === 'checkbox') {
                    currentRegistroData[key] = insomniaForm.elements[key].checked;
                } else {
                    currentRegistroData[key] = value.trim(); // Trim whitespace
                }
            }

            // Validate data
            const validationErrors = validateRegistroData(currentRegistroData);
            if (validationErrors.length > 0) {
                alert('Errores de validación:\n' + validationErrors.join('\n'));
                return;
            }

            const editingId = editingRegistroIdInput.value;
            if (editingId) {
                const index = registros.findIndex(r => r.id.toString() === editingId);
                if (index > -1) {
                    registros[index] = { ...registros[index], ...currentRegistroData };
                }
                alert('Registro actualizado exitosamente!');
            } else {
                currentRegistroData.id = Date.now();
                registros.push(currentRegistroData);
                alert('Registro guardado exitosamente!');
            }

            // Safe localStorage operations
            if (safeLocalStorageSet('insomniaRegistros', JSON.stringify(registros))) {
                safeLocalStorageSet('userName', currentRegistroData.nombre);
                renderRegistros();
                resetFormAndEditingState();
            }
        } catch (error) {
            console.error('Error saving registro:', error);
            alert('Error al guardar el registro. Por favor, intente de nuevo.');
        }
    });

    // Format time to AM/PM
    function formatTimeToAMPM(timeString) {
        if (!timeString) return 'N/A';
        const [hours, minutes] = timeString.split(':');
        let h = parseInt(hours, 10);
        const m = parseInt(minutes, 10);
        if (isNaN(h) || isNaN(m)) return 'N/A';
        const ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12 || 12;
        return `${h}:${m < 10 ? '0' : ''}${m} ${ampm}`;
    }

    // Generate HTML for PDF export
    function getRegistroAsHTML(registro) {
        const boolToStr = (val) => val ? 'Sí' : 'No';

        const dateObj = new Date(registro.fecha);
        const displayDate = dateObj.toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' });

        // Sanitize all text content for PDF
        const sanitizedData = {
            nombre: sanitizeHTML(registro.nombre || 'N/A'),
            actividadesCama: sanitizeHTML(registro.actividadesCama || 'N/A').replace(/\n/g, '<br>'),
            pensamientosEmocionesNoDormir: sanitizeHTML(registro.pensamientosEmocionesNoDormir || 'N/A').replace(/\n/g, '<br>'),
            actividadSalirCama: sanitizeHTML(registro.actividadSalirCama || 'N/A').replace(/\n/g, '<br>'),
            intervencionesUtilizadas: sanitizeHTML(registro.intervencionesUtilizadas || 'N/A').replace(/\n/g, '<br>'),
            notasAdicionales: sanitizeHTML(registro.notasAdicionales || 'N/A').replace(/\n/g, '<br>')
        };

        return `
            <div class="pdf-export-content" style="margin-bottom: 20px; page-break-after: always; padding: 20px; border: 1px solid #eee; background-color: #fff; color: #000;">
                <h1 style="color: #000; font-size: 1.5em; margin-bottom: 15px; text-align: center;">Autorregistro de Control de Estímulos para el Insomnio</h1>
                <p style="margin-bottom: 5px;"><span class="label">Nombre:</span> ${sanitizedData.nombre}</p>
                <p style="margin-bottom: 15px;"><span class="label">Fecha:</span> ${displayDate}</p>
                
                <h2 style="color: #000; font-size: 1.2em; margin-top: 20px; margin-bottom: 10px; border-bottom: 1px solid #ccc; padding-bottom: 5px;">Actividades Previas</h2>
                <p><span class="label">Evitó estimulantes:</span> ${boolToStr(registro.evitarEstimulantes)}</p>
                <p><span class="label">Evitó ejercicio intenso cerca de dormir:</span> ${boolToStr(registro.evitarEjercicioIntenso)}</p>
                <p><span class="label">Evitó alimentos abundantes antes de acostarse:</span> ${boolToStr(registro.evitarAlimentosAbundantes)}</p>
                <p><span class="label">Evitó exposición a luz azul antes de dormir:</span> ${boolToStr(registro.evitarExposicionLuz)}</p>
                <p><span class="label">Manejo de estrés y preocupación:</span> ${boolToStr(registro.evitarEstresPreocupacion)}</p>

                <h2 style="color: #000; font-size: 1.2em; margin-top: 20px; margin-bottom: 10px; border-bottom: 1px solid #ccc; padding-bottom: 5px;">Detalles del Sueño</h2>
                <p><span class="label">Hora de Ir a la Cama (intento de dormir):</span> ${formatTimeToAMPM(registro.horaIrCama)}</p>
                <p><span class="label">Actividades en la Cama:</span><br>${sanitizedData.actividadesCama}</p>
                <p><span class="label">Pensamientos/Emociones al No Dormir:</span><br>${sanitizedData.pensamientosEmocionesNoDormir}</p>
                <p><span class="label">¿Se Levantó de la cama?:</span> ${boolToStr(registro.meLevanteCama)}</p>
                ${registro.meLevanteCama ? `
                    <p><span class="label">Hora de Salir de la Cama:</span> ${formatTimeToAMPM(registro.horaSalirCama)}</p>
                    <p><span class="label">Actividad Realizada al Salir de la Cama:</span><br>${sanitizedData.actividadSalirCama}</p>
                    <p><span class="label">Hora de Regresar a la Cama:</span> ${formatTimeToAMPM(registro.horaRegresarCama)}</p>
                ` : ''}
                <p><span class="label">Hora de Dormir (aproximada):</span> ${formatTimeToAMPM(registro.horaDormirFinalmente)}</p>
                <p><span class="label">Hora de Levantarse (fija por la mañana):</span> ${formatTimeToAMPM(registro.horaLevantarseFija)}</p>
                <p><span class="label">Calidad del Sueño (1-5):</span> ${registro.calidadSueno || 'N/A'} / 5</p>

                <h2 style="color: #000; font-size: 1.2em; margin-top: 20px; margin-bottom: 10px; border-bottom: 1px solid #ccc; padding-bottom: 5px;">Retroalimentación</h2>
                <p><span class="label">Intervenciones Utilizadas:</span><br>${sanitizedData.intervencionesUtilizadas}</p>
                <p><span class="label">Efectividad de la Intervención (1-5):</span> ${registro.efectividadIntervencion || 'N/A'} / 5</p>
                <p><span class="label">Notas Adicionales:</span><br>${sanitizedData.notasAdicionales}</p>
            </div>
        `;
    }

    // Generate PDF image using html2canvas
    async function generatePdfImage(registrosToPreview) {
        if (typeof html2canvas === 'undefined') {
            throw new Error('html2canvas library not loaded');
        }

        let combinedHtml = '';
        registrosToPreview.forEach(reg => {
            combinedHtml += getRegistroAsHTML(reg);
        });

        const tempDiv = document.createElement('div');
        tempDiv.style.position = 'absolute';
        tempDiv.style.left = '-9999px';
        tempDiv.style.width = '750px';
        tempDiv.innerHTML = combinedHtml;
        document.body.appendChild(tempDiv);

        try {
            const canvas = await html2canvas(tempDiv, {
                scale: 1.5,
                useCORS: true,
                logging: false,
                width: tempDiv.scrollWidth,
                height: tempDiv.scrollHeight,
                windowWidth: tempDiv.scrollWidth,
                windowHeight: tempDiv.scrollHeight
            });

            return canvas.toDataURL('image/png');
        } finally {
            // Always clean up the temporary div
            if (document.body.contains(tempDiv)) {
                document.body.removeChild(tempDiv);
            }
        }
    }

    // Show PDF preview modal
    async function showPdfPreview(registrosToPreview) {
        // Check if required libraries are loaded
        if (typeof html2canvas === 'undefined') {
            alert('Error: La librería html2canvas no se pudo cargar. Verifique su conexión a internet.');
            return;
        }

        pdfPreviewArea.innerHTML = '<p aria-live="polite">Generando previsualización...</p>';
        pdfPreviewModal.style.display = 'flex';

        // Focus management for accessibility
        const closeBtn = document.getElementById('closePreviewModalBtn');
        closeBtn.focus();

        try {
            const imageDataUrl = await generatePdfImage(registrosToPreview);
            pdfPreviewArea.innerHTML = `<img src="${imageDataUrl}" alt="Previsualización del PDF" style="max-width: 100%; height: auto;">`;
        } catch (error) {
            console.error("Error generando previsualización:", error);
            pdfPreviewArea.innerHTML = '<p role="alert">Error al generar la previsualización. Intente de nuevo.</p>';
        }
    }

    // Modal close handlers with better accessibility
    function closeModal() {
        pdfPreviewModal.style.display = 'none';
        // Return focus to the button that opened the modal
        if (currentRegistroForPdf) {
            const triggerButton = document.querySelector(`[data-id="${currentRegistroForPdf.id}"].export-single-preview`);
            if (triggerButton) triggerButton.focus();
        } else if (allRegistrosForPdf) {
            exportarTodosConPreviewBtn.focus();
        }
    }

    closePreviewModalBtn.addEventListener('click', closeModal);
    closePreviewModalFooterBtn.addEventListener('click', closeModal);

    // Close modal on outside click
    window.addEventListener('click', (event) => {
        if (event.target === pdfPreviewModal) {
            closeModal();
        }
    });

    // Close modal on Escape key
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && pdfPreviewModal.style.display === 'flex') {
            closeModal();
        }
    });

    // PDF download handler
    downloadPdfActualBtn.addEventListener('click', async () => {
        try {
            // Check if jsPDF is loaded
            if (typeof window.jspdf === 'undefined') {
                alert('Error: La librería jsPDF no se pudo cargar. Verifique su conexión a internet.');
                return;
            }

            const { jsPDF } = window.jspdf;
            const pdf = new jsPDF('p', 'pt', 'a4');

            let registrosParaDescargar = [];
            let baseFileName = "Autorregistro_Insomnio";

            if (allRegistrosForPdf) {
                registrosParaDescargar = [...registros].sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
                if (registrosParaDescargar.length > 0) {
                    const firstDate = new Date(registrosParaDescargar[0].fecha).toLocaleDateString('es-ES', { year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/\//g, '-');
                    const lastDate = new Date(registrosParaDescargar[registrosParaDescargar.length - 1].fecha).toLocaleDateString('es-ES', { year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/\//g, '-');
                    const sanitizedName = sanitizeHTML(registrosParaDescargar[0].nombre || 'Usuario').replace(/[^a-zA-Z0-9_-]/g, '_');
                    baseFileName = `Todos_Autorregistros_Insomnio_${sanitizedName}_${firstDate}_a_${lastDate}`;
                }
            } else if (currentRegistroForPdf) {
                registrosParaDescargar = [currentRegistroForPdf];
                const recordDate = new Date(currentRegistroForPdf.fecha).toLocaleDateString('es-ES', { year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/\//g, '-');
                const sanitizedName = sanitizeHTML(currentRegistroForPdf.nombre || 'Usuario').replace(/[^a-zA-Z0-9_-]/g, '_');
                baseFileName = `Autorregistro_Insomnio_${recordDate}_${sanitizedName}`;
            } else {
                alert("No hay registro seleccionado para descargar.");
                return;
            }

            if (registrosParaDescargar.length === 0) {
                alert("No hay registros para exportar.");
                return;
            }

            // Show loading indicator
            downloadPdfActualBtn.textContent = 'Generando PDF...';
            downloadPdfActualBtn.disabled = true;

            const imageDataUrl = await generatePdfImage(registrosParaDescargar);

            const imgProps = pdf.getImageProperties(imageDataUrl);
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const imgWidth = pdfWidth - 40;
            const imgHeight = (imgProps.height * imgWidth) / imgProps.width;
            const pageHeight = pdf.internal.pageSize.getHeight() - 40;

            let heightLeft = imgHeight;
            let position = 0;

            pdf.addImage(imageDataUrl, 'PNG', 20, position + 20, imgWidth, imgHeight);
            heightLeft -= pageHeight;

            while (heightLeft > 0) {
                position -= pageHeight;
                pdf.addPage();
                pdf.addImage(imageDataUrl, 'PNG', 20, position + 20, imgWidth, imgHeight);
                heightLeft -= pageHeight;
            }

            pdf.save(`${baseFileName}.pdf`);
            pdfPreviewModal.style.display = 'none';

        } catch (error) {
            console.error('Error generating PDF:', error);
            alert('Error al generar el PDF. Por favor, intente de nuevo.');
        } finally {
            // Reset button state
            downloadPdfActualBtn.textContent = 'Descargar PDF Definitivo';
            downloadPdfActualBtn.disabled = false;
        }
    });

    // Export all records handler
    exportarTodosConPreviewBtn.addEventListener('click', () => {
        if (registros.length === 0) {
            alert("No hay registros para exportar.");
            return;
        }
        const sortedRegistros = [...registros].sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
        allRegistrosForPdf = true;
        currentRegistroForPdf = null;
        showPdfPreview(sortedRegistros);
    });

    // Delete all data button handler
    const borrarTodosBtn = document.getElementById('borrarTodosBtn');
    if (borrarTodosBtn) {
        borrarTodosBtn.addEventListener('click', () => {
            if (confirm('¿Estás seguro de que quieres borrar TODOS tus registros de insomnio guardados localmente? Esta acción no se puede deshacer.')) {
                try {
                    localStorage.removeItem('insomniaRegistros');
                    localStorage.removeItem('userName');
                    alert('Datos borrados. Recarga la página.');
                    window.location.reload();
                } catch (e) {
                    alert('Error al borrar los datos: ' + e.message);
                }
            }
        });
    }

    // Initialize the app
    renderRegistros();
});