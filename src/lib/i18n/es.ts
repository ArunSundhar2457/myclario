export const es: Record<string, string> = {
  // Navegación
  "nav.dashboard": "Inicio",
  "nav.transactions": "Transacciones",
  "nav.budgets": "Presupuestos",
  "nav.planner": "Agenda",
  "nav.insights": "Análisis",
  "nav.settings": "Ajustes",
  "nav.signOut": "Cerrar sesión",
  "nav.signedOut": "Sesión cerrada",
  "brand.tagline": "Tu dinero. Tu día. En orden.",

  // Ajustes
  "settings.title": "Ajustes",
  "settings.description": "Gestiona tu perfil, moneda, idioma y datos de la cuenta.",
  "settings.displayName": "Nombre visible",
  "settings.displayNamePlaceholder": "Tu nombre",
  "settings.currency": "Moneda",
  "settings.language": "Idioma",
  "settings.export": "Exportar mis datos",
  "settings.exported": "Datos exportados",
  "settings.delete": "Eliminar cuenta",
  "settings.deleting": "Eliminando…",
  "settings.deleted": "Cuenta eliminada",
  "settings.confirmTitle": "¿Estás seguro?",
  "settings.confirmDescription":
    "Esto eliminará tu cuenta y todos tus datos de forma permanente. No se puede deshacer.",
  "settings.needHelp": "¿Necesitas ayuda?",
  "settings.saved": "Guardado",
  "settings.languageToast": "Idioma actualizado: recarga para ver Clario en {language}.",
  "settings.refresh": "Recargar",
  "settings.versionLine": "Clario v{version} · Actualizado {date}",

  // Panel
  "dashboard.greeting": "Qué bueno verte.",
  "dashboard.greetingNamed": "Qué bueno verte, {name}.",
  "dashboard.income": "Ingresos",
  "dashboard.spent": "Gastos",
  "dashboard.balance": "Saldo",
  "dashboard.todaysTasks": "Tareas de hoy",
  "dashboard.viewAll": "Ver todas",
  "dashboard.noTasks": "Sin tareas para hoy 🎉",
  "dashboard.spendingTrend": "Tendencia de gasto",
  "dashboard.byCategory": "Por categoría",
  "dashboard.noDataYet": "Aún sin datos",
  "dashboard.noCategoryData": "Añade transacciones para ver tu mezcla de categorías.",

  // Transacciones
  "transactions.title": "Transacciones",
  "transactions.subtitle": "Registra ingresos y gastos para tener una imagen honesta de tu dinero.",
  "transactions.emptyIncome": "Aún sin ingresos",
  "transactions.emptyExpenses": "Aún sin gastos",
  "transactions.emptyHint": "Añade tu primer registro para empezar a ver tu dinero.",
  "transactions.addIncome": "Añadir ingreso",
  "transactions.addExpense": "Añadir gasto",
  "transactions.exportCsv": "Exportar CSV",
  "transactions.importStatement": "Importar extracto",
  "transactions.previous": "Anterior",
  "transactions.next": "Siguiente",

  // Importación de extractos
  "import.title": "Revisar extracto",
  "import.description": "Revisa los movimientos detectados y corrígelos antes de añadirlos.",
  "import.pickFile": "Elegir archivo",
  "import.reading": "Leyendo el extracto en este dispositivo…",
  "import.rowCount": "Filas encontradas",
  "import.selected": "Seleccionadas",
  "import.expenses": "Gastos",
  "import.income": "Ingresos",
  "import.selectionLimit": "Puedes importar hasta {count} movimientos por lote.",
  "import.skipped": "Se omitieron {count} filas vacías",
  "import.selectValid": "Seleccionar filas válidas",
  "import.deselectAll": "Quitar selección",
  "import.include": "Incluir",
  "import.date": "Fecha",
  "import.descriptionColumn": "Descripción",
  "import.type": "Tipo",
  "import.amount": "Importe",
  "import.category": "Categoría",
  "import.importSelected": "Importar {count} seleccionadas",
  "import.success": "Se importaron {count} transacciones",
  "import.moreRows": "Quedan {count} filas por revisar o importar.",
  "import.errorFileType": "Elige un extracto CSV, TSV, de texto o PDF.",
  "import.errorFileSize": "El archivo es demasiado grande. Elige uno de menos de 15 MB.",
  "import.errorEmpty": "Este archivo parece estar vacío.",
  "import.errorHeaders":
    "No encontramos columnas de fecha e importe. Elige un extracto con encabezados.",
  "import.errorTooManyRows":
    "El archivo tiene más de 2.000 filas. Divídelo en extractos más pequeños.",
  "import.errorNoRows": "No se encontraron movimientos debajo de los encabezados.",
  "import.errorCouldNotRead": "No pudimos leer el archivo. Prueba otra exportación del banco.",
  "import.pdfScanHint":
    "Aún no se admiten PDF escaneados. Exporta el extracto como CSV o usa un PDF con texto.",
  "import.tryAnother": "Elegir otro archivo",
  "import.dropTitle": "Suelta el extracto para empezar",
  "import.dropHint": "CSV, TSV o PDF con texto",

  // Presupuestos
  "budgets.title": "Presupuestos",
  "budgets.empty": "Aún sin presupuestos",
  "budgets.edit": "Editar",
  "budgets.delete": "Eliminar",

  // Agenda
  "planner.title": "Agenda",
  "planner.empty": "Nada planeado aún",
  "planner.emptyHint": "Añade tu primera tarea para {date} y marca el tono del día.",
  "planner.addTask": "Añadir tarea",

  // Análisis
  "insights.title": "Análisis con IA",
  "insights.subtitle": "Deja que Clario lea tu mes y te diga lo que más importa.",
  "insights.quickTip": "Consejo rápido",
  "insights.refresh": "Actualizar",
  "insights.generateTitle": "Genera tu análisis",
  "insights.generateHint":
    "Clario analizará los ingresos, gastos y presupuestos del mes seleccionado y te dará una lectura serena de tu situación.",
  "insights.generate": "Generar análisis",

  // Común
  "common.save": "Guardar",
  "common.cancel": "Cancelar",
  "common.saving": "Guardando…",

  // Lhana
  "nav.lhana": "Pregunta a Lhana",
  "lhana.title": "Pregunta a Lhana",
  "lhana.greeting": "Hola, soy Lhana ✨",
  "lhana.intro":
    "Tu guía de dinero tranquila y sin juicios. Pregúntame lo que quieras sobre tu mes y te explicaré qué significa — y qué hacer después.",
  "lhana.readonlyNote": "Lhana explica y recomienda — nunca modifica tus registros.",
  "lhana.placeholder": "Pregunta sobre tu dinero…",
  "lhana.send": "Enviar",
  "lhana.cancel": "Detener",
  "lhana.thinking": "Lhana está pensando…",
  "lhana.error": "Lhana no puede responder ahora — inténtalo de nuevo en un momento.",
  "lhana.limitQuota": "Has alcanzado el límite de Lhana de hoy. ¡Se renueva mañana!",
  "lhana.limitCooldown": "Lhana está tomando aire — espera un momento, por favor.",
  "lhana.promptSpending": "¿A dónde fue mi dinero este mes?",
  "lhana.promptAfford": "¿Puedo permitirme una compra de ₹5.000?",
  "lhana.promptMonth": "¿Cómo va mi presupuesto?",
  "lhana.promptChange": "¿Qué podría mejorar?",
  "lhana.why": "¿Por qué? Pregunta a Lhana",
  "lhana.askAbout": "Pregunta a Lhana sobre esto",
  "lhana.stopped": "Detenido — la respuesta de Lhana se canceló.",
  "lhana.degraded": "Ahora mismo te muestro tus cifras sin el comentario de Lhana.",
  "lhana.fallbackNoData":
    "Todavía no veo ingresos, gastos ni presupuestos para este mes. Añade algunos registros y empezaré a detectar patrones.",
  "lhana.fallbackSummary":
    "En {month} ingresaste {income} y gastaste {spent}, así que te quedan {net}. Pregúntame por una categoría o tus presupuestos para más detalle.",
  "lhana.card.income": "Ingresos",
  "lhana.card.spent": "Gastado",
  "lhana.card.netLeft": "Queda este mes",
  "lhana.card.vsPrevious": "Gasto vs mes pasado",
  "lhana.card.thisMonth": "Este mes",
  "lhana.card.previousMonth": "Mes pasado",
  "lhana.card.recentActivity": "Actividad reciente",
  "lhana.card.purchase": "Compra",
  "lhana.card.leftAfter": "Queda después:",
  "lhana.card.used": "usado",

  // Apariencia
  "theme.label": "Apariencia",
  "theme.light": "Claro",
  "theme.dark": "Oscuro",
  "theme.system": "Sistema",
};

export default es;
