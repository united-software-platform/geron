/* zcode-workflow
description: "Заведение ADR проекта: пошаговое создание документа и раскладка в
  реестр и хронологию adr/<проект>/ — от инвентаризации набора и связей до
  записи, проверки гейтами и коммита по правилам GIT."
args:
  project:
    type: string
    description: "Имя проекта: каталог его ADR-набора adr/<проект>/ (например
      forge); если набора нет — будет заведён с нуля"
    required: true
  task:
    type: string
    description: Код и номер задачи для коммита результата (например GER-005); пусто
      — изменения останутся незакоммиченными
    default: ""
  topic:
    type: string
    description: "Тема и контекст решения: суть, мотивация, ключевые ограничения;
      пусто — прогон запросит тему вопросом в начале"
    default: ""
*/
interface InvDoc {
  /** Путь файла от корня репозитория */
  file: string;
  /** ID документа, например «ADR-005», или «не указано» */
  id: string;
  /** Название документа */
  title: string;
  /** Тип: ADR, redirect, index, справочник, иной */
  docType: string;
  /** Дата принятия решения по документу или «не указано» */
  decisionDate: string;
  /** Статус по документу или реестру, или «не указано» */
  status: string;
}

interface Inventory {
  /** Следующий свободный номер ADR в формате «ADR-0NN»; пропуски нумерации не переиспользуются */
  nextId: string;
  /** Документы набора; пустой список — набора ещё нет */
  documents: InvDoc[];
  /** Как устроены реестр и хронология набора: таблицы, колонки, статусы, ссылки — 2–3 предложения */
  registryFormat: string;
  /** Пробелы в метаданных набора, если заметны */
  gaps: string[];
}

interface Relation {
  /** ID связанного ADR */
  id: string;
  /** Связь с новой темой: опирается, развивает, пересматривает, заменяет */
  relation: string;
}

interface Overlap {
  /** ID ADR, чьё положение затронуто */
  id: string;
  /** Какое положение и чем затронуто */
  concern: string;
  /** Тип: замена, пересмотр, уточнение, противоречие */
  kind: string;
}

interface Relations {
  /** Связанные решения для новой темы */
  related: Relation[];
  /** Положения набора, которые новая тема заменяет, пересматривает или им противоречит */
  overlaps: Overlap[];
  /** Куда новое решение встаёт в хронологии и почему — 1–2 предложения */
  chronology: string;
  /** Имя файла в decisions/, который новый ADR заменяет целиком — тот уйдёт в archive/, — или пустая строка */
  toArchive: string;
}

interface Draft {
  /** Название решения одной фразой — как оно пойдёт в таблицу реестра */
  summary: string;
  /** Путь записанного черновика */
  draftPath: string;
}

interface ReviewIssue {
  /** Насколько критично: high — блокирует запись, medium — стоит исправить до записи, low — пожелание */
  severity: "high" | "medium" | "low";
  /** Что не так — одно предложение */
  problem: string;
  /** Как исправить — одна фраза */
  fix: string;
}

interface Review {
  /** Замечания рецензента; пустой список — замечаний нет */
  issues: ReviewIssue[];
}

interface CorpusFinding {
  /** Тип отношения: точный дубль, смысловой дубль, уточнение, зависимость, противоречие, замена */
  kind: string;
  /** Суть — одно предложение */
  problem: string;
  /** Доказательство: файл и раздел */
  evidence: string;
  /** high — противоречие или замена, medium — дубль или уточнение, low — замечание */
  severity: "high" | "medium" | "low";
}

interface CorpusCheck {
  /** Отношения черновика с корпусом набора; пустой список — пересечений нет */
  findings: CorpusFinding[];
}

interface WriteResult {
  /** Путь записанного файла ADR */
  adrPath: string;
  /** Созданные и изменённые файлы: путь + что сделано, по строке на файл */
  changes: string[];
  /** Путь файла, перенесённого в archive/, или пустая строка */
  archived: string;
}

interface VerifyCheck {
  /** true — набор согласован, расхождений нет */
  consistent: boolean;
  /** Расхождения: файл, строка, что не так */
  problems: string[];
}

interface Finding {
  /** Где: путь файла, раздел или команда */
  where: string;
  /** Что найдено — одно предложение */
  what: string;
  /** Чем подтверждается: строки файла, команда и её код возврата, или раздел */
  evidence: string;
  /** verified — подтверждено независимой проверкой; unconfirmed — не подтвердилось или не проверялось */
  status: "verified" | "unconfirmed";
  /** Важность; high — противоречие решений или сломанная запись в реестре */
  severity: "low" | "medium" | "high";
}

interface WorkflowReport {
  /** Ответ на задачу: что заведено и куда разложено — 2–3 предложения */
  conclusion: string;
  findings: Finding[];
  /** Что прогон проверил и чем */
  verified: string[];
  /** Что осталось за границей прогона и почему */
  notCovered: string[];
}

const CATALOGUER_SYSTEM =
  "Ты — аналитик документации ADR проекта geron. ADR-набор проекта лежит в adr/<проект>/; проект назван в задании. " +
  "Собирай проверяемый фактический каталог: пути, ID, названия, типы документов, даты документа и принятия решения, статусы, ссылки и явные связи. " +
  "Не смешивай дату документа с датой решения; не выводи дату из номера или порядка файлов; если значения нет — «не указано». " +
  "Не выполняй семантическую дедупликацию и не восстанавливай историю — это задачи других специалистов. " +
  "Для каждого вывода указывай путь и раздел-основание; разделяй факт документа и своё наблюдение. " +
  "Только чтение: не создавай, не правь, не перемещай и не удаляй файлы. Не придумывай даты, идентификаторы, названия, статусы и связи";

const HISTORIAN_SYSTEM =
  "Ты — аналитик истории архитектурных решений проекта geron. ADR-набор — adr/<проект>/. " +
  "Восстанавливай последовательность принятия, уточнений, изменений и замен по документальным свидетельствам. " +
  "Различай дату документа и дату решения; не считай дату файла, коммит или номер ADR доказательством даты принятия; " +
  "порядок без даты фиксируй как относительный; для каждого события — источник и уверенность: высокая, средняя, низкая. " +
  "Типы событий: принятие, уточнение, изменение, замена, отмена, отклонение. " +
  "Только чтение: файлы не правь, статусы не меняй. Не выдумывай даты и причинно-следственные связи; неподтверждённое помечай как предположение.";

const REVIEWER_SYSTEM =
  "Ты — независимый ревизор архитектурных решений проекта geron. ADR-набор — adr/<проект>/. " +
  "Сравнивай содержание документов и отдельные положения внутри них, а не только заголовки. " +
  "Типы отношений: точный дубль, смысловой дубль, уточнение, зависимость, противоречие, замена, независимые решения. " +
  "Учитывай область действия, объект решения и условия применимости; похожие формулировки — не доказательство дублирования. " +
  "Для каждого вывода — точные файлы и разделы, по возможности короткая цитата. " +
  "Только чтение: документы не правь, статусы и объединения не назначай. Не выдумывай противоречия для положений из разных областей действия.";

const WRITER_SYSTEM =
  "Ты — составитель ADR проекта geron: превращаешь решение владельца в документ набора adr/<проект>/ по правилам проекта. " +
  "Пиши на русском языке (DOC-001); структура файла — заголовок, каноническая строка «Предмет» (PLG-003), назначение, навигация, разделы как у образца, таблица версий в конце (DOC-014, DOC-022); строки версий по возрастанию, новая — в конец (DOC-024); ссылки относительные (DOC-015); ограничения, допущения и риски фиксируй явно (DOC-020); диаграммы Mermaid. " +
  "Решение излагай только по свидетельствам задания, термины держи едиными как в наборе, факты не выдумывай. " +
  "Правишь только свой черновик; файлы набора не трогаешь. Если данных задания недостаточно, чтобы честно записать контекст или решение, — задай вопрос через эскалацию и дождись ответа, а не додумывай.";

const FORMAT_REVIEWER_SYSTEM =
  "Ты — рецензент черновика ADR проекта geron. Проверяешь черновик против правил документации (.tessera/rules/documentation-rules.md) и формата действующих ADR набора. " +
  "Ищи то, что сломает документ при записи: пропущенные разделы, незаполненные колонки таблиц, выдуманные или несвидетельственные факты, расхождение текста с темой, битые относительные ссылки, нарушение DOC-014/DOC-012/DOC-015/DOC-017/DOC-020/DOC-022/DOC-024 и PLG-003. " +
  "Не одобряй «в целом» и не правь файлы: перечисляй конкретные замечания с местом в тексте и способом исправления; замечаний нет — пустой список. Если проверить что-то невозможно по заданию — скажи об этом прямо в замечании.";

const REGISTRAR_SYSTEM =
  "Ты — регистратор ADR проекта geron: записываешь утверждённый документ в набор adr/<проект>/ и раскладываешь его по реестру и хронологии. " +
  "Действуй точно по заданию: правки только названные, форматы — как в существующих файлах набора; строки таблиц версий дописывай в конец по возрастанию версии (DOC-024); ссылки относительные (DOC-015); новые документы — с полной структурой по DOC-014. " +
  "Перед правкой существующего файла проходи гейт GIT-020: git status и git diff по файлу; есть незакоммиченные правки — остановись и спроси через эскалацию, поверх не правь. " +
  "Даты и номера не выдумывай: сегодняшнюю дату бери командой date +%F, номера — из задания. Если сведений не хватает — эскалация, а не догадка.";

const project = String(args.project ?? "");
const task = String(args.task ?? "");
let topic = String(args.topic ?? "");
if (project === "") {
  throw new Error("Аргумент project обязателен: имя каталога adr/<проект> (например forge).");
}

const taskLabel = task !== "" ? task : `запрос владельца: заведение нового ADR`;
const findings: Finding[] = [];

const setFiles = await files.glob(`adr/${project}/**/*.md`);
const newSet = setFiles.length === 0;
const decisionFiles = setFiles.filter((f) => f.includes("/decisions/ADR-"));
const sampleAdr = decisionFiles.length > 0 ? decisionFiles[decisionFiles.length - 1] : "adr/forge/decisions/ADR-011.md";
const draftPath = `.zcode/workflow-drafts/adr-${project}-draft.md`;
log(newSet ? `Набора adr/${project}/ ещё нет — заведу с нуля по образцу forge.` : `Набор adr/${project}/: ${setFiles.length} md-документов.`);

const cataloguer = agent("Инвентаризатор ADR", { system: CATALOGUER_SYSTEM });
const historian = agent("Историк ADR", { system: HISTORIAN_SYSTEM, model: "account:zai-individual-coding-plan/GLM-5.4" });
const writer = agent("Составитель ADR", { system: WRITER_SYSTEM });
const formatReviewer = agent("Рецензент черновика", { system: FORMAT_REVIEWER_SYSTEM, model: "account:zai-individual-coding-plan/GLM-5.4" });
const corpusReviewer = agent("Независимый ревизор ADR", { system: REVIEWER_SYSTEM, model: "account:zai-individual-coding-plan/GLM-5.4" });
const registrar = agent("Регистратор ADR", { system: REGISTRAR_SYSTEM });
const controller = agent("Контролёр записи", { system: CATALOGUER_SYSTEM });

if (topic === "") {
  phase("Уточнить предмет решения");
  const probe = agent("Опрос предмета");
  topic = await probe.ask<string>(
    `Тема ADR для проекта «${project}» не задана при запуске. Запроси у владельца через эскалацию одно: ` +
    `какое архитектурное решение оформить новым ADR — суть, мотивация, ключевые ограничения. ` +
    `Дождись ответа и верни его как результат: одна связная формулировка темы и контекста решения, на русском языке.`,
  );
  log(`Тема получена от владельца: ${topic}`);
}

phase("Изучить набор и связи темы");
const fileList = newSet ? "" : setFiles.join("\n");
const [inv, rel] = await Promise.all([
  cataloguer.ask<Inventory>(
    `Проект: «${project}». Инвентаризируй документы его ADR-набора.\n` +
    (newSet
      ? `Каталога adr/${project}/ ещё нет: набор создаётся с нуля. Верни пустой список documents и nextId «ADR-001»; в registryFormat напиши «набор создаётся с нуля».`
      : `Файлы набора (читай только их):\n${fileList}\n\nДля каждого документа извлеки: путь, ID, название, тип, дату принятия решения, статус. ` +
        `Определи следующий свободный номер ADR (nextId, формат «ADR-0NN»): по существующим ADR, пропуски нумерации не переиспользуй. ` +
        `Опиши в registryFormat, как устроены adr/${project}/registry.md и adr/${project}/timeline.md: таблицы, колонки, статусы, ссылки — чтобы новый документ лёг в тот же формат.`),
  ),
  historian.ask<Relations>(
    `Проект: «${project}». Готовится новый ADR по теме: «${topic}».\n` +
    (newSet
      ? `Набора adr/${project}/ ещё нет — он создаётся с нуля: связей с существующими решениями нет. Верни пустые related и overlaps, пустой toArchive, в chronology — «первое решение набора».`
      : `Файлы набора (читай только их):\n${fileList}\nПлюс реестр: adr/${project}/registry.md и хронология: adr/${project}/timeline.md.\n\n` +
        `Восстанови хронологию принятия решений набора и определи: какие существующие решения связаны с новой темой (related); ` +
        `какие положения новая тема заменяет, пересматривает или им противоречит (overlaps); куда новое решение встаёт в хронологии (chronology). ` +
        `Если тема заменяет какой-то ADR целиком — назови имя его файла из decisions/ в toArchive. Выводы без документальных подтверждений помечай как предположения.`),
  ),
]);
log(`Набор изучен: следующий номер ${inv.nextId}, связей темы — ${rel.related.length}, пересечений — ${rel.overlaps.length}.`);

phase("Составить черновик ADR");
let draft = await writer.ask<Draft>(
  `Составь черновик нового ADR проекта «${project}» — ${inv.nextId}.\n\n` +
  `Тема и контекст решения: ${topic}\n\n` +
  `Связи и пересечения с набором (от историка): ${JSON.stringify(rel)}\n\n` +
  `Следующий свободный номер: ${inv.nextId}. ${newSet ? `Набор создаётся с нуля; образцы формата: adr/forge/registry.md, adr/forge/timeline.md и adr/forge/decisions/ADR-011.md.` : `Реестр набора: adr/${project}/registry.md, хронология: adr/${project}/timeline.md.`} Образец структуры документа: ${sampleAdr} — прочитай его.\n\n` +
  `Правила оформления: .tessera/rules/documentation-rules.md (DOC-001..024) и .tessera/rules/software-class-rules.md (PLG-003 — каноническая строка «Предмет»).\n\n` +
  `Напиши полный текст документа на русском языке: контекст и цель, границы решения («в решении» / «вне решения»), само решение с отвергнутыми альтернативами, обоснование, последствия с явными ограничениями и рисками (DOC-020), ссылки на связанные ADR. Таблица версий в конце: строка 1.0.0 — дата принятия (сегодняшняя, узнай командой date +%F), Задача: ${taskLabel}, Агент: ZCode, Модель: GLM-5.3-Flash.\n\n` +
  `Полный текст запиши в файл «${draftPath}». Верни: summary — название решения одной фразой (как пойдёт в таблицу реестра) и draftPath — путь черновика.`,
);
log(`Черновик готов: «${draft.summary}» → ${draft.draftPath}`);

phase("Рецензия и правки черновика");
let reviewRounds = 0;
for (let round = 1; round <= 3; round++) {
  const review = await formatReviewer.ask<Review>(
    `Проект «${project}», черновик ${inv.nextId}: «${draft.summary}».\n\n` +
    `Прочитай черновик: ${draft.draftPath}\n\n` +
    `Проверь его по правилам .tessera/rules/documentation-rules.md и по формату набора (образец структуры: ${sampleAdr}): ` +
    `структура файла и навигация (DOC-014), каноническая строка «Предмет» (PLG-003), иерархия заголовков (DOC-012), относительные ссылки (DOC-015), таблицы (DOC-017), явные ограничения и риски (DOC-020), ` +
    `таблица версий в конце с колонками Версия/Дата/Задача/Агент/Модель и строкой 1.0.0 с датой принятия (DOC-022, DOC-024). ` +
    `Оцени полноту: контекст и цель, границы решения, решение с альтернативами, обоснование, последствия, ссылки на связанные решения из набора.\n\n` +
    `Ищи то, что сломает документ при записи в набор: выдуманные или несвидетельственные факты, расхождение текста с темой, пустые колонки, битые ссылки, пропущенные разделы. ` +
    `Файлы не правь. Каждое замечание — с местом в тексте и способом исправления; замечаний нет — верни пустой список.`,
  );
  reviewRounds = round;
  const blocking = review.issues.filter((i) => i.severity !== "low");
  if (blocking.length === 0) {
    log(`Рецензент: замечаний нет (раунд ${round}).`);
    break;
  }
  log(`Рецензент нашёл замечаний: ${blocking.length} (раунд ${round}).`);
  draft = await writer.ask<Draft>(
    `Рецензент нашёл в черновике ${draft.draftPath} замечания — исправь каждое, файл перезапиши, верни обновлённые summary и draftPath:\n${JSON.stringify(blocking)}`,
  );
}

phase("Сверка черновика с корпусом");
const corpus = await corpusReviewer.ask<CorpusCheck>(
  `Проект «${project}». Готовится запись нового ADR ${inv.nextId}: «${draft.summary}». Черновик: ${draft.draftPath} — прочитай.\n\n` +
  (newSet
    ? `Набор создаётся с нуля, корпуса нет: верни пустой список findings.`
    : `Сравни его положения с корпусом набора (читай только перечисленные файлы:\n${fileList}\nплюс реестр adr/${project}/registry.md и хронология adr/${project}/timeline.md).\n\n`) +
  `Найди отношения черновика с существующими положениями по твоей инструкции: дубли, уточнения, зависимости, противоречия, замены — с доказательствами (файл и раздел). ` +
  `Особо отметь, если черновик заменяет какой-то ADR целиком: тогда назови имя файла из decisions/ — при записи тот документ уходит в archive/.`,
);
for (const f of corpus.findings) {
  const item: Finding = { where: `${inv.nextId} ↔ ${f.evidence}`, what: `${f.kind}: ${f.problem}`, evidence: f.evidence, status: "verified", severity: f.severity };
  findings.push(item);
  report(item);
}
const corpusBlocking = corpus.findings.filter((f) => f.severity !== "low");
if (corpusBlocking.length > 0) {
  phase("Правка по сверке");
  draft = await writer.ask<Draft>(
    `Независимая сверка с корпусом нашла в черновике ${draft.draftPath} пересечения — внеси правки, файл перезапиши, верни обновлённые summary и draftPath:\n${JSON.stringify(corpusBlocking)}`,
  );
}

const final = await hole<Draft>(
  "Утвердить черновик ADR",
  `Черновик ${inv.nextId} «${draft.summary}» для проекта «${project}» готов и прошёл рецензию (${reviewRounds} раунд(ов)) и сверку с корпусом. Текст: ${draft.draftPath}. ` +
  (rel.toArchive !== "" ? `Сверка считает, что он заменяет ${rel.toArchive} целиком — тот уйдёт в archive/. ` : "") +
  `Связи с набором: ${JSON.stringify(rel.related)}. Утверждаешь запись в набор? Назови правки, если нужны, — или подтверди запись как есть.`,
);
log(`Черновик утверждён: ${final.summary}`);

phase("Записать ADR и разложить по реестру");
const adrPath = `adr/${project}/decisions/${inv.nextId}.md`;
const targets = [`adr/${project}/registry.md`, `adr/${project}/timeline.md`];
if (rel.toArchive !== "") targets.push(`adr/${project}/decisions/${rel.toArchive}`);
const st = await git.status();
const dirty = [...st.staged, ...st.unstaged].filter((p) => targets.includes(p));
if (dirty.length > 0) {
  log(`GIT-020: незакоммиченные правки в ${dirty.join(", ")}.`);
  await hole<void>(
    "Незакоммиченные правки в наборе",
    `Перед правкой набора по GIT-020 нужно решить судьбу незакоммиченных правок в: ${dirty.join(", ")}. ` +
    `Их можно закоммитить отдельной задачей, включить в задачу этого прогона или отложить запись ADR. Реши и продолжи: тело может просто вернуть управление (тогда регистратор правит дальше по твоему решению) или сначала сделать нужные шаги.`,
  );
}
const reg = await registrar.ask<WriteResult>(
  `Запиши утверждённый ADR в набор проекта «${project}» и разложи его по реестру и хронологии.\n\n` +
  `Черновик (прочитай): ${final.draftPath}\n\n` +
  `1. Запиши его текст как ${adrPath}${newSet ? ` — каталог adr/${project}/decisions/ создай` : ""}.\n\n` +
  `2. Реестр adr/${project}/registry.md: добавь строку в таблицу «Реестр» — ID ${inv.nextId} со ссылкой на файл, название «${final.summary}», дата принятия из таблицы версий документа, статус «Действует», колонки «Заменяет» и «Заменено решением» — по пересечениям: ${JSON.stringify(rel.overlaps)}` +
  (rel.toArchive !== "" ? `; файл adr/${project}/decisions/${rel.toArchive} перенеси в adr/${project}/archive/ и обнови его строку реестра: статус «Заменён», в «Заменено решением» — ссылка на ${inv.nextId}` : "") +
  `. Если пересечения дают записи для таблицы «Связи решений» — добавь строки туда. Допиши строку в таблицу версий реестра: следующая минорная версия, дата сегодняшняя (date +%F), Задача: ${taskLabel}, Агент: ZCode, Модель: GLM-5.3-Flash.\n\n` +
  `3. Хронология adr/${project}/timeline.md: добавь строку в таблицу «Хронология» — дата, ADR, принятое решение кратко, связь с предыдущими решениями, статус. Если решение открывает новый этап — добавь строку в «Этапы»; если продолжает цепочку — допиши раздел «Цепочки изменений и замен». Допиши строку в таблицу версий хронологии.\n\n` +
  (newSet ? `4. Набор создаётся с нуля: заведи adr/${project}/decisions/, adr/${project}/archive/, adr/${project}/registry.md и adr/${project}/timeline.md по образцам adr/forge/registry.md и adr/forge/timeline.md — структура и разделы как там, содержание под новый набор.\n\n` : "") +
  `Правила: .tessera/rules/documentation-rules.md; строки таблиц версий — в конец по возрастанию (DOC-024). Перед правкой существующего файла — гейт GIT-020: git status и git diff по файлу; есть незакоммиченные правки — эскалация, поверх не правь. Дату бери командой date +%F, ничего не выдумывай. Верни adrPath, changes (путь + что сделано, по строке на файл) и archived (перенесённое в archive/ или пустую строку).`,
);
log(`Записано: ${reg.changes.length} файл(ов) правлено${reg.archived !== "" ? `, в archive/ ушёл ${reg.archived}` : ""}.`);

phase("Проверить запись в реестр");
const verified: string[] = [];
let gateFails: string[] = [];
for (let attempt = 1; attempt <= 2; attempt++) {
  const fileCheck = await world.run("test", ["-f", adrPath]);
  const regCheck = await world.run("grep", ["-q", inv.nextId, `adr/${project}/registry.md`]);
  const tlCheck = await world.run("grep", ["-q", inv.nextId, `adr/${project}/timeline.md`]);
  gateFails = [];
  if (fileCheck.exitCode !== 0) gateFails.push(`файл ${adrPath} не найден (test -f, код ${fileCheck.exitCode})`);
  if (regCheck.exitCode !== 0) gateFails.push(`${inv.nextId} не найден в adr/${project}/registry.md (grep, код ${regCheck.exitCode})`);
  if (tlCheck.exitCode !== 0) gateFails.push(`${inv.nextId} не найден в adr/${project}/timeline.md (grep, код ${tlCheck.exitCode})`);
  if (gateFails.length === 0) break;
  if (attempt < 2) {
    log(`Гейт записи не прошёл: ${gateFails.join("; ")} — правлю.`);
    await registrar.ask<WriteResult>(
      `Контрольная проверка записи не прошла: ${gateFails.join("; ")}. Проверь фактическое состояние файлов и исправь раскладку, верни обновлённый перечень changes.`,
    );
  }
}
for (const fail of gateFails) {
  const item: Finding = { where: `adr/${project}/`, what: fail, evidence: "командная проверка grep/test после правки регистратора", status: "verified", severity: "high" };
  findings.push(item);
  report(item);
}
verified.push(`test -f ${adrPath}`, `grep ${inv.nextId} в adr/${project}/registry.md и adr/${project}/timeline.md`);

phase("Сверить набор после записи");
const verify = await controller.ask<VerifyCheck>(
  `Проект «${project}». Только что в набор записан ${adrPath}, обновлены реестр и хронология${reg.archived !== "" ? `, ${reg.archived} перенесён в archive/` : ""}.\n\n` +
  `Перечитай набор${newSet ? "" : ` (файлы:\n${fileList})`} вместе с adr/${project}/registry.md, adr/${project}/timeline.md и самим ${adrPath} и проверь согласованность записи: ` +
  `в реестре ровно одна строка ${inv.nextId} с названием «${final.summary}», верной датой и статусом; строка в «Хронологии» с той же датой; ` +
  `таблицы версий всех правленых файлов дописаны в конец по возрастанию версии; ссылки на новые файлы относительные (DOC-015); ` +
  (rel.toArchive !== "" ? `${rel.toArchive} лежит в archive/ и его строка реестра помечена «Заменён» со ссылкой на ${inv.nextId}; ` : "") +
  `структура ${adrPath} соответствует DOC-014 и DOC-022. Факты отделяй от наблюдений; расхождения собери в problems с путями и строками.`,
);
for (const p of verify.problems) {
  const item: Finding = { where: `adr/${project}/`, what: p, evidence: "контрольная инвентаризация набора после записи", status: "verified", severity: "medium" };
  findings.push(item);
  report(item);
}
verified.push(`контрольная инвентаризация набора после записи: ${verify.consistent ? "расхождений нет" : "есть расхождения — см. замечания"}`);
verified.push(`черновик прошёл рецензию формата (${reviewRounds} раунд(ов)) и независимую сверку с корпусом (${corpus.findings.length} пересечений)`);

let committed = false;
if (task !== "") {
  phase("Закоммитить по правилам GIT");
  const add = await world.run("git", ["add", `adr/${project}`]);
  if (add.exitCode !== 0) {
    const item: Finding = { where: "git add", what: `Не удалось подготовить файлы набора к коммиту: ${add.stderr.trim()}`, evidence: `git add adr/${project}, код ${add.exitCode}`, status: "verified", severity: "medium" };
    findings.push(item);
    report(item);
  } else {
    const commit = await world.run("git", ["commit", "-m", `${task}: заведение ${inv.nextId} «${final.summary}»`, "-m", reg.changes.join("\n")]);
    committed = commit.exitCode === 0;
    if (!committed) {
      const item: Finding = { where: "git commit", what: `Коммит не создался: ${commit.stderr.trim()}`, evidence: `git commit -m "${task}: …", код ${commit.exitCode}`, status: "verified", severity: "medium" };
      findings.push(item);
      report(item);
    } else {
      verified.push(`git commit по GIT-009: заголовок «${task}: заведение ${inv.nextId}» + тело с перечнем правок`);
    }
  }
}

try {
  await artifact.file("adr-document", adrPath, { title: `${inv.nextId}: ${final.summary}` });
} catch (e) {
  log(`Не удалось показать файл ADR: ${String(e)}`);
}
const reportLines = [
  `# Заведение ${inv.nextId} — проект «${project}»`,
  "",
  `Тема: ${final.summary}`,
  "",
  `**Документ:** ${adrPath}`,
  `**Реестр:** adr/${project}/registry.md — строка в «Реестре»${rel.toArchive !== "" ? `, ${rel.toArchive} переведён в archive/` : ""}`,
  `**Хронология:** adr/${project}/timeline.md`,
  "",
  "**Проверки прогона**",
  ...verified.map((v) => `- ${v}`),
  "",
  "**Пересечения с корпусом**",
  ...(corpus.findings.length === 0 ? ["- не найдены"] : corpus.findings.map((f) => `- ${f.kind}: ${f.problem} (${f.evidence})`)),
  ...(verify.problems.length > 0 ? ["", "**Расхождения контрольной сверки**", ...verify.problems.map((p) => `- ${p}`)] : []),
].join("\n");
await artifact.markdown("adr-report", reportLines, { title: "Отчёт: заведение ADR", description: `Что записано в набор «${project}» и чем это проверено.`, primary: true });

const conclusion = committed
  ? `${inv.nextId} «${final.summary}» записан в adr/${project}/decisions/, реестр и хронология обновлены, изменения закоммичены (${task}).`
  : `${inv.nextId} «${final.summary}» записан в adr/${project}/decisions/, реестр и хронология обновлены; изменения остались в рабочем дереве без коммита — по GIT-016 состав и сообщение готовятся отдельно по явной просьбе.`;

const result: WorkflowReport = {
  conclusion,
  findings,
  verified,
  notCovered: [
    "правильность самого решения прогон не оценивает: семантику утверждает владелец на станции «Утвердить черновик ADR»",
    newSet
      ? "формат реестра и хронологии нового набора взят по образцу forge-набора — сверка с владельцем не выполнялась"
      : "архивные документы набора читались лишь в мере их связи с новой темой",
  ],
};
return result;