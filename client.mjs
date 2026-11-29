/** Captae's self-contained Studio workbench. Only the authenticated RPC bridge carries business data. */
const keys = 'workbench|intro|server|ready|offline|refresh|download|url|format|resolution|best|add|library|search|empty|selected|clear|process|choose|convert|trim|concat|subtitle|share_video|library_add_tag|library_set_category|start|startTime|endTime|mute|source|platform|auto|language|tags|category|tasks|emptyTasks|details|cancel|queued|running|done|failed|cancelled|interrupted|files|fetch|loading|close|result|path|unavailable|tools|degraded|more|error|noFiles|limit|one|two|invalidTime|invalidUrl|saved|note|order|seconds|comma|optional|emptyCategory'.split('|')
const rows = {
 en: 'Media workbench|From a link to your next cut.|Files and tools run on the Studio server. Downloads stay there, not on this browser device.|Engine ready|Engine unavailable|Refresh|Download|Media link|Format|Resolution|Best available|Add download|Library|Search|Add a public media link above to begin your library.|selected|Clear|Process selection|Select a library item to begin.|Convert|Trim|Join clips|Subtitles|Transcript & frames|Add tags|Set category|Start task|Start|End|Remove audio|Subtitle source|Platform subtitles|Automatic|Language|Tags|Category|Task timeline|Downloads and processing tasks will appear here.|Details|Cancel|Queued|Running|Complete|Failed|Cancelled|Interrupted|Output files|Download file|Loading…|Close|Result|Local path on the Studio server|Unavailable|Server tools|Local speech recognition is not configured. Automatic subtitles may fail if a platform has no subtitles.|Showing a limited result set.|Error|No downloadable output file was reported.|The file exceeds the browser download limit of 512 MB. Use its server path.|Select exactly one item.|Select at least two video clips.|End must follow start. Use non-negative seconds.|Enter a valid HTTP or HTTPS URL.|Task added|Public links only; sites may require login or refuse downloads. This view lists actual files without streaming server media.|Join order: selection order|Seconds, e.g. 0 and 12.5|Separate with commas|Optional code, e.g. en or zh|Empty removes the category',
 zh: '媒体工作台|从一个链接，到下一段作品。|文件和工具运行在 Studio 服务端。下载保存在那里，不会直接保存到当前浏览器设备。|引擎已就绪|引擎不可用|刷新|下载素材|媒体链接|格式|分辨率|最佳可用|添加下载|素材库|搜索|从上方添加公开媒体链接，开始收集素材。|已选|清空|处理所选素材|先从素材库选择文件。|格式转换|截取片段|拼接视频|提取字幕|文字稿与关键帧|添加标签|设置分类|开始任务|开始时间|结束时间|移除声音|字幕来源|平台字幕|自动选择|语言|标签|分类|任务时间线|添加下载或处理素材后，任务会显示在这里。|查看详情|取消|排队中|运行中|已完成|失败|已取消|已中断|输出文件|下载文件|加载中…|关闭|结果|Studio 服务端本地路径|不可用|服务端工具|尚未配置本地语音识别。平台没有字幕时，自动字幕可能失败。|当前仅显示部分结果。|错误|任务未返回可下载的输出文件。|文件超过浏览器下载上限 512 MB，请使用服务端路径。|请选择一个素材。|请选择至少两段视频。|结束时间须大于开始时间，请输入非负秒数。|请输入有效的 HTTP 或 HTTPS 链接。|任务已添加|仅支持公开链接；站点可能需要登录或拒绝下载。这里只展示真实素材记录，不直接播放服务端媒体。|拼接顺序：按选择先后|单位为秒，例如 0 和 12.5|多个标签以英文逗号分隔|可留空，如 en 或 zh|留空可移出分类',
 'zh-TW': '媒體工作台|從一個連結，到下一段作品。|檔案與工具在 Studio 伺服器執行。下載儲存在該處，不會直接存到目前瀏覽器裝置。|引擎已就緒|引擎無法使用|重新整理|下載素材|媒體連結|格式|解析度|最佳可用|新增下載|素材庫|搜尋|從上方新增公開媒體連結，開始收集素材。|已選|清除|處理所選素材|先從素材庫選取檔案。|格式轉換|擷取片段|合併影片|擷取字幕|逐字稿與關鍵影格|新增標籤|設定分類|開始工作|開始時間|結束時間|移除音訊|字幕來源|平台字幕|自動選擇|語言|標籤|分類|工作時間軸|新增下載或處理素材後，工作會出現在這裡。|查看詳細資訊|取消|排隊中|執行中|已完成|失敗|已取消|已中斷|輸出檔案|下載檔案|載入中…|關閉|結果|Studio 伺服器本機路徑|無法使用|伺服器工具|尚未設定本機語音辨識。平台沒有字幕時，自動字幕可能失敗。|目前僅顯示部分結果。|錯誤|工作未回傳可下載的輸出檔案。|檔案超過瀏覽器下載上限 512 MB，請使用伺服器路徑。|請選取一個素材。|請選取至少兩段影片。|結束時間必須大於開始時間，請輸入非負秒數。|請輸入有效的 HTTP 或 HTTPS 連結。|已新增工作|僅支援公開連結；網站可能需要登入或拒絕下載。此處顯示真實素材記錄，不直接播放伺服器媒體。|合併順序：依選取先後|單位為秒，例如 0 與 12.5|以英文逗號分隔標籤|可留空，如 en 或 zh|留空可移出分類',
 ja: 'メディア作業室|リンクから、次の作品へ。|ファイルとツールは Studio サーバー上で動作します。保存先はこの端末ではなくサーバーです。|エンジン準備完了|エンジン利用不可|更新|ダウンロード|メディアリンク|形式|解像度|利用可能な最高画質|ダウンロード追加|ライブラリ|検索|上の公開リンクから素材を集めましょう。|選択中|解除|選択素材を処理|ライブラリから素材を選択してください。|形式変換|切り抜き|動画を結合|字幕|文字起こしとキーフレーム|タグ追加|分類を設定|タスク開始|開始|終了|音声を除去|字幕の取得元|配信元の字幕|自動|言語|タグ|分類|タスクのタイムライン|開始したダウンロードや処理をここに表示します。|詳細|キャンセル|待機中|実行中|完了|失敗|取消済み|中断|出力ファイル|ファイルを保存|読み込み中…|閉じる|結果|Studio サーバー上のローカルパス|利用不可|サーバーツール|ローカル音声認識は未設定です。配信元に字幕がない場合、自動字幕は失敗することがあります。|一部の結果を表示しています。|エラー|保存できる出力ファイルは報告されていません。|512 MB の上限を超えています。サーバーのパスをご利用ください。|素材を1つ選択してください。|動画を2つ以上選択してください。|終了は開始より後にし、0以上の秒数を入力してください。|有効な HTTP / HTTPS URL を入力してください。|タスクを追加しました|公開リンクに対応。一部のサイトはログインが必要、または取得を拒否します。実際の素材を表示し、サーバーの動画は再生しません。|結合順序：選択した順|秒単位。例：0、12.5|コンマで区切ります|任意のコード。例：en、zh|空欄で分類を解除',
 ko: '미디어 작업실|링크에서 다음 작품까지.|파일과 도구는 Studio 서버에서 실행됩니다. 다운로드는 현재 기기가 아닌 서버에 저장됩니다.|엔진 준비됨|엔진 사용 불가|새로고침|다운로드|미디어 링크|형식|해상도|최고 가용 화질|다운로드 추가|라이브러리|검색|위에 공개 미디어 링크를 추가하세요.|선택됨|선택 해제|선택한 자료 처리|라이브러리에서 자료를 선택하세요.|형식 변환|구간 자르기|영상 합치기|자막|대본과 주요 프레임|태그 추가|분류 설정|작업 시작|시작|끝|오디오 제거|자막 출처|플랫폼 자막|자동|언어|태그|분류|작업 타임라인|다운로드와 처리 작업이 여기에 표시됩니다.|자세히|취소|대기 중|실행 중|완료|실패|취소됨|중단됨|출력 파일|파일 다운로드|불러오는 중…|닫기|결과|Studio 서버의 로컬 경로|사용 불가|서버 도구|로컬 음성 인식이 설정되지 않았습니다. 플랫폼에 자막이 없으면 자동 자막이 실패할 수 있습니다.|일부 결과만 표시합니다.|오류|다운로드 가능한 출력 파일이 없습니다.|512 MB 제한을 초과합니다. 서버 경로를 사용하세요.|자료를 하나 선택하세요.|영상 두 개 이상을 선택하세요.|끝은 시작보다 뒤여야 하며 0 이상의 초를 입력하세요.|올바른 HTTP 또는 HTTPS URL을 입력하세요.|작업 추가됨|공개 링크만 지원합니다. 일부 사이트는 로그인이 필요하거나 다운로드를 거부합니다. 실제 자료만 표시하며 서버 미디어를 재생하지 않습니다.|합치는 순서: 선택 순서|초 단위, 예: 0과 12.5|쉼표로 구분하세요|선택 코드, 예: en 또는 zh|비워 두면 분류 해제',
 fr: 'Atelier média|D’un lien à votre prochain montage.|Les fichiers et outils fonctionnent sur le serveur Studio. Les téléchargements restent sur le serveur, pas sur cet appareil.|Moteur prêt|Moteur indisponible|Actualiser|Télécharger|Lien média|Format|Résolution|Meilleure disponible|Ajouter le téléchargement|Bibliothèque|Rechercher|Ajoutez un lien public ci-dessus pour commencer.|sélectionné(s)|Effacer|Traiter la sélection|Sélectionnez un élément de la bibliothèque.|Convertir|Découper|Assembler|Sous-titres|Transcription et images clés|Ajouter des étiquettes|Définir la catégorie|Lancer la tâche|Début|Fin|Retirer le son|Source des sous-titres|Sous-titres de la plateforme|Automatique|Langue|Étiquettes|Catégorie|Chronologie des tâches|Les téléchargements et traitements apparaîtront ici.|Détails|Annuler|En attente|En cours|Terminée|Échec|Annulée|Interrompue|Fichiers produits|Télécharger le fichier|Chargement…|Fermer|Résultat|Chemin local sur le serveur Studio|Indisponible|Outils du serveur|La reconnaissance vocale locale n’est pas configurée. Les sous-titres automatiques peuvent échouer sans sous-titres de la plateforme.|Résultats limités affichés.|Erreur|Aucun fichier téléchargeable signalé.|Le fichier dépasse 512 Mo. Utilisez le chemin sur le serveur.|Sélectionnez un seul élément.|Sélectionnez au moins deux vidéos.|La fin doit suivre le début. Saisissez des secondes positives ou nulles.|Saisissez une URL HTTP ou HTTPS valide.|Tâche ajoutée|Liens publics uniquement. Certains sites exigent une connexion ou refusent le téléchargement. Les fichiers réels sont affichés sans lecture des médias du serveur.|Assemblage : ordre de sélection|Secondes, par exemple 0 et 12.5|Séparez par des virgules|Code facultatif, ex. en ou zh|Vide pour retirer la catégorie',
 es: 'Taller multimedia|De un enlace a tu próximo montaje.|Los archivos y herramientas se ejecutan en el servidor Studio. Las descargas se guardan allí, no en este dispositivo.|Motor listo|Motor no disponible|Actualizar|Descargar|Enlace multimedia|Formato|Resolución|Mejor disponible|Añadir descarga|Biblioteca|Buscar|Añade un enlace público arriba para empezar.|seleccionados|Limpiar|Procesar selección|Selecciona un archivo de la biblioteca.|Convertir|Recortar|Unir vídeos|Subtítulos|Transcripción y fotogramas|Añadir etiquetas|Asignar categoría|Iniciar tarea|Inicio|Final|Quitar audio|Origen de subtítulos|Subtítulos de la plataforma|Automático|Idioma|Etiquetas|Categoría|Cronología de tareas|Las descargas y los procesos aparecerán aquí.|Detalles|Cancelar|En cola|En curso|Completada|Fallida|Cancelada|Interrumpida|Archivos de salida|Descargar archivo|Cargando…|Cerrar|Resultado|Ruta local en el servidor Studio|No disponible|Herramientas del servidor|El reconocimiento de voz local no está configurado. Los subtítulos automáticos pueden fallar si la plataforma no los ofrece.|Se muestra un conjunto limitado.|Error|No se indicó ningún archivo descargable.|El archivo supera 512 MB. Usa la ruta del servidor.|Selecciona un solo archivo.|Selecciona al menos dos vídeos.|El final debe ser posterior al inicio. Usa segundos no negativos.|Introduce una URL HTTP o HTTPS válida.|Tarea añadida|Solo enlaces públicos. Algunos sitios exigen iniciar sesión o rechazan descargas. Esta vista muestra archivos reales sin reproducir los medios del servidor.|Unión: orden de selección|Segundos, por ejemplo 0 y 12.5|Sepáralas con comas|Código opcional, p. ej. en o zh|Vacío para quitar la categoría',
 de: 'Medienwerkstatt|Vom Link zum nächsten Schnitt.|Dateien und Werkzeuge laufen auf dem Studio-Server. Downloads werden dort gespeichert, nicht auf diesem Gerät.|Engine bereit|Engine nicht verfügbar|Aktualisieren|Herunterladen|Medienlink|Format|Auflösung|Beste verfügbare|Download hinzufügen|Bibliothek|Suchen|Mit einem öffentlichen Link oben beginnen.|ausgewählt|Leeren|Auswahl bearbeiten|Ein Element aus der Bibliothek auswählen.|Konvertieren|Zuschneiden|Clips verbinden|Untertitel|Transkript und Schlüsselbilder|Tags hinzufügen|Kategorie festlegen|Aufgabe starten|Start|Ende|Ton entfernen|Untertitelquelle|Plattformuntertitel|Automatisch|Sprache|Tags|Kategorie|Aufgabenverlauf|Downloads und Bearbeitungen erscheinen hier.|Details|Abbrechen|In Warteschlange|Läuft|Abgeschlossen|Fehlgeschlagen|Abgebrochen|Unterbrochen|Ausgabedateien|Datei herunterladen|Wird geladen…|Schließen|Ergebnis|Lokaler Pfad auf dem Studio-Server|Nicht verfügbar|Serverwerkzeuge|Lokale Spracherkennung ist nicht eingerichtet. Automatische Untertitel können ohne Plattformuntertitel fehlschlagen.|Es wird eine begrenzte Auswahl angezeigt.|Fehler|Keine herunterladbare Ausgabedatei gemeldet.|Die Datei überschreitet 512 MB. Bitte den Serverpfad verwenden.|Genau ein Element auswählen.|Mindestens zwei Videoclips auswählen.|Ende muss nach Start liegen. Nicht negative Sekunden eingeben.|Gültige HTTP- oder HTTPS-URL eingeben.|Aufgabe hinzugefügt|Nur öffentliche Links. Manche Seiten verlangen eine Anmeldung oder verweigern Downloads. Echte Dateien werden ohne Wiedergabe der Servermedien angezeigt.|Reihenfolge: Auswahlreihenfolge|Sekunden, etwa 0 und 12.5|Mit Kommas trennen|Optionaler Code, z. B. en oder zh|Leer lassen zum Entfernen',
 pt: 'Oficina multimédia|De um link ao próximo corte.|Os ficheiros e ferramentas funcionam no servidor Studio. As transferências ficam lá, não neste dispositivo.|Motor pronto|Motor indisponível|Atualizar|Transferir|Link multimédia|Formato|Resolução|Melhor disponível|Adicionar transferência|Biblioteca|Pesquisar|Adicione um link público acima para começar.|selecionados|Limpar|Processar seleção|Selecione um item da biblioteca.|Converter|Recortar|Juntar vídeos|Legendas|Transcrição e fotogramas|Adicionar etiquetas|Definir categoria|Iniciar tarefa|Início|Fim|Remover áudio|Origem das legendas|Legendas da plataforma|Automático|Idioma|Etiquetas|Categoria|Cronologia das tarefas|As transferências e operações aparecem aqui.|Detalhes|Cancelar|Em fila|Em execução|Concluída|Falhou|Cancelada|Interrompida|Ficheiros de saída|Transferir ficheiro|A carregar…|Fechar|Resultado|Caminho local no servidor Studio|Indisponível|Ferramentas do servidor|O reconhecimento de voz local não está configurado. As legendas automáticas podem falhar se a plataforma não as oferecer.|É apresentado um conjunto limitado.|Erro|Não foi indicado um ficheiro transferível.|O ficheiro ultrapassa 512 MB. Use o caminho do servidor.|Selecione apenas um item.|Selecione pelo menos dois vídeos.|O fim deve seguir o início. Use segundos não negativos.|Introduza um URL HTTP ou HTTPS válido.|Tarefa adicionada|Apenas links públicos. Alguns sites exigem início de sessão ou recusam transferências. São mostrados ficheiros reais sem reprodução dos conteúdos do servidor.|Junção: ordem de seleção|Segundos, por exemplo 0 e 12.5|Separe com vírgulas|Código opcional, como en ou zh|Vazio para remover a categoria',
 ru: 'Медиамастерская|От ссылки к следующему монтажу.|Файлы и инструменты работают на сервере Studio. Загрузки сохраняются там, а не на устройстве с браузером.|Движок готов|Движок недоступен|Обновить|Скачать|Ссылка на медиа|Формат|Разрешение|Лучшее доступное|Добавить загрузку|Библиотека|Поиск|Добавьте общедоступную ссылку выше, чтобы начать.|выбрано|Сбросить|Обработать выбранное|Выберите файл из библиотеки.|Конвертировать|Обрезать|Объединить|Субтитры|Расшифровка и ключевые кадры|Добавить теги|Задать категорию|Запустить задачу|Начало|Конец|Удалить звук|Источник субтитров|Субтитры платформы|Автоматически|Язык|Теги|Категория|Хронология задач|Загрузки и задачи обработки появятся здесь.|Подробности|Отменить|В очереди|Выполняется|Готово|Ошибка|Отменено|Прервано|Выходные файлы|Скачать файл|Загрузка…|Закрыть|Результат|Локальный путь на сервере Studio|Недоступно|Инструменты сервера|Локальное распознавание речи не настроено. Автоматические субтитры могут не сработать без субтитров платформы.|Показана часть результатов.|Ошибка|Нет доступного для скачивания файла.|Файл больше 512 МБ. Используйте путь на сервере.|Выберите ровно один файл.|Выберите минимум два видео.|Конец должен быть позже начала. Введите неотрицательные секунды.|Введите корректный URL HTTP или HTTPS.|Задача добавлена|Только общедоступные ссылки. Некоторые сайты требуют вход или запрещают скачивание. Здесь показаны реальные файлы без воспроизведения медиа сервера.|Порядок объединения: порядок выбора|Секунды, например 0 и 12.5|Разделяйте запятыми|Необязательный код, например en или zh|Пусто — убрать категорию',
 ar: 'ورشة الوسائط|من رابط إلى عملك التالي.|تعمل الملفات والأدوات على خادم Studio. تحفظ التنزيلات هناك وليس على جهاز المتصفح هذا.|المحرك جاهز|المحرك غير متاح|تحديث|تنزيل|رابط الوسائط|الصيغة|الدقة|أفضل دقة متاحة|إضافة تنزيل|المكتبة|بحث|أضف رابط وسائط عاماً أعلاه لبدء مكتبتك.|محدد|مسح|معالجة التحديد|حدد ملفاً من المكتبة للبدء.|تحويل الصيغة|قص مقطع|دمج المقاطع|الترجمة النصية|نص وإطارات رئيسية|إضافة وسوم|تعيين الفئة|بدء المهمة|البداية|النهاية|إزالة الصوت|مصدر الترجمة|ترجمة المنصة|تلقائي|اللغة|الوسوم|الفئة|الخط الزمني للمهام|تظهر التنزيلات ومهام المعالجة هنا.|التفاصيل|إلغاء|في الانتظار|قيد التنفيذ|مكتملة|فشلت|ملغاة|متوقفة|ملفات الإخراج|تنزيل الملف|جار التحميل…|إغلاق|النتيجة|مسار محلي على خادم Studio|غير متاح|أدوات الخادم|لم يتم إعداد التعرف المحلي على الكلام. قد تفشل الترجمة التلقائية إذا لم توفر المنصة ترجمة.|يتم عرض مجموعة محدودة من النتائج.|خطأ|لا يوجد ملف إخراج قابل للتنزيل.|يتجاوز الملف حد 512 ميغابايت. استخدم مسار الخادم.|حدد ملفاً واحداً فقط.|حدد مقطعي فيديو على الأقل.|يجب أن تكون النهاية بعد البداية. أدخل ثواني غير سالبة.|أدخل عنوان HTTP أو HTTPS صالحاً.|تمت إضافة المهمة|روابط عامة فقط. قد تتطلب المواقع تسجيل الدخول أو تمنع التنزيل. تعرض ملفات حقيقية دون بث وسائط الخادم.|ترتيب الدمج: حسب التحديد|بالثواني، مثلاً 0 و12.5|افصل الوسوم بفاصلة|رمز اختياري مثل en أو zh|اتركها فارغة لإزالة الفئة',
 tr: 'Medya atölyesi|Bir bağlantıdan sonraki kurguna.|Dosyalar ve araçlar Studio sunucusunda çalışır. İndirmeler bu tarayıcı cihazına değil, sunucuya kaydedilir.|Motor hazır|Motor kullanılamıyor|Yenile|İndir|Medya bağlantısı|Biçim|Çözünürlük|En iyi kullanılabilir|İndirme ekle|Kütüphane|Ara|Başlamak için yukarıya herkese açık bağlantı ekleyin.|seçili|Temizle|Seçimi işle|Kütüphaneden bir dosya seçin.|Dönüştür|Kırp|Klipleri birleştir|Altyazılar|Döküm ve anahtar kareler|Etiket ekle|Kategori belirle|Görevi başlat|Başlangıç|Bitiş|Sesi kaldır|Altyazı kaynağı|Platform altyazıları|Otomatik|Dil|Etiketler|Kategori|Görev zaman çizelgesi|İndirmeler ve işleme görevleri burada görünür.|Ayrıntılar|İptal|Sırada|Çalışıyor|Tamamlandı|Başarısız|İptal edildi|Kesildi|Çıktı dosyaları|Dosyayı indir|Yükleniyor…|Kapat|Sonuç|Studio sunucusundaki yerel yol|Kullanılamıyor|Sunucu araçları|Yerel konuşma tanıma ayarlanmamış. Platformda altyazı yoksa otomatik altyazı başarısız olabilir.|Sınırlı sayıda sonuç gösteriliyor.|Hata|İndirilebilir çıktı dosyası bildirilmedi.|Dosya 512 MB sınırını aşıyor. Sunucu yolunu kullanın.|Tam olarak bir dosya seçin.|En az iki video klibi seçin.|Bitiş başlangıçtan sonra olmalı. Negatif olmayan saniye girin.|Geçerli bir HTTP veya HTTPS URL girin.|Görev eklendi|Yalnızca herkese açık bağlantılar. Siteler oturum açmayı gerektirebilir veya indirmeyi reddedebilir. Gerçek dosyalar sunucu medyası oynatılmadan gösterilir.|Birleştirme sırası: seçim sırası|Saniye olarak, ör. 0 ve 12.5|Virgülle ayırın|İsteğe bağlı kod, ör. en veya zh|Kategoriyi kaldırmak için boş bırakın'
}
export const messages = Object.fromEntries(Object.entries(rows).map(([locale, row]) => {
 const values = row.split('|')
 if (values.length !== keys.length) throw new Error(`Incomplete Captae translation: ${locale} (${values.length}/${keys.length})`)
 return [locale, Object.fromEntries(keys.map((key, i) => [key, values[i]]))]
}))
const textPreviewLabels = { en: 'Read text', zh: '查看文本', 'zh-TW': '查看文字', ja: 'テキストを表示', ko: '텍스트 보기', fr: 'Lire le texte', es: 'Leer texto', de: 'Text lesen', pt: 'Ler texto', ru: 'Читать текст', ar: 'قراءة النص', tr: 'Metni oku' }
for (const [locale, text] of Object.entries(textPreviewLabels)) messages[locale].viewText = text

const workspaceKeys = 'assistant|browser|settings|all|video|audio|image|active|paused|pause|resume|retry|presets|noPresets|runPreset|authorization|authorizationHint|activity|noActivity|defaults|parallel|save|settingsSaved|speech|storage|preview|original|previewLimit|selectTask|welcome|skip|begin|setup|importLink|browserHint|browserSteps|upstream|filter|originStudio|originAssistant|mcpTools|previewLoading|previewFailed|preferencesUnavailable|precise|inspect|sourcePage|stage|noMatch|openLibrary|controlsUnavailable|onboardingDownload|onboardingProcess|onboardingTools|onboardingAssistant'.split('|')
const workspaceRows = {
 en: 'AI assistant|Browser access|Settings|All|Video|Audio|Images|In progress|Paused|Pause|Resume|Retry|Presets|No presets are available for this account.|Run preset|Allow Studio assistants to use Captae|This permission controls Captae tools for your Studio account. It does not connect an external desktop assistant.|Operation log|No assistant tasks have been recorded.|Download defaults|Parallel tasks|Save preferences|Preferences saved|Speech recognition|Storage location|Play preview|Download original|Media previews load up to 32 MB. Larger originals can be downloaded separately.|Select a task or library item to inspect.|Get started|Skip guide|Start collecting|Setup checklist|Use this link|The companion sends a link only when you click. It does not read login cookies or sniff background traffic.|Install the companion, enter your Studio workbench address, then send a public page or media link. Review the link here before starting a download.|Get the native Captae app|Filter|Studio interface|Studio assistant|Available Studio tools|Loading real media…|Preview is unavailable for this file.|Preferences could not be loaded. Existing settings were not changed.|Frame-accurate trim|Read media info|Source page|Current stage|No matching records.|Open library|This action is unavailable for this task.|Download your first item|Process a library item|Check server tools|Authorize assistant tools',
 zh: 'AI 助手|浏览器接入|设置|全部|视频|音频|图片|进行中|已暂停|暂停|恢复|重试|预设|此账号暂无可用预设。|运行预设|允许 Studio 助手使用 Captae|此授权控制当前 Studio 账号的 Captae 工具，不代表已连接外部桌面助手。|操作日志|尚无助手任务记录。|默认下载设置|同时运行任务|保存设置|设置已保存|语音识别|保存位置|播放预览|下载原文件|媒体预览最多加载 32 MB；更大的原文件可单独下载。|选择一个任务或素材，查看详情。|开始使用|跳过引导|开始收集素材|上手清单|使用这个链接|配套扩展仅在点击时发送链接，不读取登录 Cookie，也不监听后台网络。|安装配套扩展，填写 Studio 工作台地址，再手动发送公开网页或媒体链接；在这里确认后才会开始下载。|获取 Captae 原生应用|筛选|Studio 界面|Studio 助手|可用 Studio 工具|正在加载真实媒体…|此文件暂时无法预览。|未能读取设置，现有配置未被更改。|精确到帧|读取媒体信息|来源页面|当前阶段|暂无匹配记录。|打开素材库|此任务暂不支持该操作。|下载第一个素材|处理一个素材|检查服务端工具|授权助手工具',
 'zh-TW': 'AI 助手|瀏覽器接入|設定|全部|影片|音訊|圖片|進行中|已暫停|暫停|繼續|重試|預設|此帳號尚無可用預設。|執行預設|允許 Studio 助手使用 Captae|此授權控制目前 Studio 帳號的 Captae 工具，不代表已連接外部桌面助手。|操作記錄|尚無助手工作記錄。|預設下載設定|同時執行工作|儲存設定|設定已儲存|語音辨識|儲存位置|播放預覽|下載原始檔案|媒體預覽最多載入 32 MB；較大的原始檔案可另行下載。|選取工作或素材以查看詳細資訊。|開始使用|略過引導|開始收集素材|入門清單|使用此連結|配套擴充功能僅在點擊時傳送連結，不讀取登入 Cookie，也不監聽背景網路。|安裝配套擴充功能並填寫 Studio 工作台地址，再手動傳送公開網頁或媒體連結；在此確認後才會下載。|取得 Captae 原生應用程式|篩選|Studio 介面|Studio 助手|可用 Studio 工具|正在載入真實媒體…|此檔案暫時無法預覽。|無法讀取設定，既有設定未變更。|影格精準剪輯|讀取媒體資訊|來源頁面|目前階段|沒有符合的記錄。|開啟素材庫|此工作暫不支援此操作。|下載第一個素材|處理一個素材|檢查伺服器工具|授權助手工具',
 ja: 'AI アシスタント|ブラウザー連携|設定|すべて|動画|音声|画像|進行中|一時停止|一時停止|再開|再試行|プリセット|このアカウントで使えるプリセットはありません。|プリセット実行|Studio アシスタントに Captae を許可|この設定は Studio アカウントのツール権限です。外部デスクトップ助手への接続を意味しません。|操作履歴|助手のタスク履歴はありません。|取得の既定値|同時実行数|設定を保存|設定を保存しました|音声認識|保存場所|プレビュー再生|元ファイルを保存|プレビューは最大32 MBです。大きい元ファイルは別途保存できます。|タスクや素材を選択すると詳細が表示されます。|使い始める|ガイドをスキップ|素材を集める|セットアップ|このリンクを使用|拡張機能はクリック時だけリンクを送信します。Cookie の読取やバックグラウンド監視はしません。|拡張機能を導入し Studio のアドレスを入力して、公開リンクを手動送信します。ここで確認してから取得します。|Captae ネイティブ版を入手|絞り込み|Studio 画面|Studio 助手|利用可能な Studio ツール|実際のメディアを読込中…|このファイルはプレビューできません。|設定を読めませんでした。保存済み設定は変更していません。|フレーム精度で切り抜く|メディア情報を取得|配信元ページ|現在の工程|一致する記録はありません。|ライブラリを開く|このタスクでは利用できません。|最初の素材を取得|素材を加工|サーバーツールを確認|助手ツールを許可',
 ko: 'AI 도우미|브라우저 연결|설정|전체|영상|오디오|이미지|진행 중|일시 정지|일시 정지|계속|재시도|프리셋|이 계정에 사용 가능한 프리셋이 없습니다.|프리셋 실행|Studio 도우미의 Captae 사용 허용|이 설정은 Studio 계정의 도구 권한입니다. 외부 데스크톱 도우미 연결을 의미하지 않습니다.|작업 기록|도우미 작업 기록이 없습니다.|다운로드 기본값|동시 작업 수|설정 저장|설정 저장됨|음성 인식|저장 위치|미리보기 재생|원본 다운로드|미리보기는 최대 32 MB입니다. 큰 원본은 별도로 다운로드할 수 있습니다.|작업이나 자료를 선택해 자세히 확인하세요.|시작하기|안내 건너뛰기|자료 수집 시작|설정 체크리스트|이 링크 사용|확장 프로그램은 클릭할 때만 링크를 보냅니다. 로그인 쿠키를 읽거나 백그라운드 통신을 감시하지 않습니다.|확장 프로그램을 설치하고 Studio 주소를 입력한 뒤 공개 링크를 수동 전송하세요. 여기서 확인해야 다운로드가 시작됩니다.|Captae 기본 앱 받기|필터|Studio 화면|Studio 도우미|사용 가능한 Studio 도구|실제 미디어 불러오는 중…|이 파일은 미리볼 수 없습니다.|설정을 읽지 못했습니다. 기존 설정은 유지됩니다.|프레임 정밀 자르기|미디어 정보 읽기|출처 페이지|현재 단계|일치하는 기록 없음.|라이브러리 열기|이 작업은 해당 기능을 지원하지 않습니다.|첫 자료 다운로드|자료 처리하기|서버 도구 확인|도우미 도구 허용',
 fr: 'Assistant IA|Accès navigateur|Paramètres|Tout|Vidéos|Audio|Images|En cours|En pause|Pause|Reprendre|Réessayer|Préréglages|Aucun préréglage disponible pour ce compte.|Exécuter|Autoriser les assistants Studio à utiliser Captae|Cette permission concerne les outils de votre compte Studio, sans connecter d’assistant de bureau externe.|Journal des opérations|Aucune tâche d’assistant enregistrée.|Valeurs de téléchargement|Tâches simultanées|Enregistrer|Préférences enregistrées|Reconnaissance vocale|Emplacement de stockage|Lire l’aperçu|Télécharger l’original|Les aperçus sont limités à 32 Mo. Les originaux plus grands peuvent être téléchargés séparément.|Sélectionnez une tâche ou un média pour ses détails.|Pour commencer|Ignorer le guide|Collecter des médias|Liste de configuration|Utiliser ce lien|L’extension envoie un lien uniquement sur clic. Elle ne lit pas les cookies et ne surveille pas le trafic en arrière-plan.|Installez l’extension, indiquez l’adresse Studio et envoyez manuellement un lien public. Confirmez-le ici avant le téléchargement.|Obtenir Captae natif|Filtrer|Interface Studio|Assistant Studio|Outils Studio disponibles|Chargement du média réel…|Aperçu indisponible pour ce fichier.|Impossible de lire les préférences. Aucun réglage existant n’a changé.|Découpe précise à l’image|Lire les informations|Page source|Étape actuelle|Aucun résultat.|Ouvrir la bibliothèque|Action indisponible pour cette tâche.|Télécharger un premier média|Traiter un média|Vérifier les outils serveur|Autoriser les outils IA',
 es: 'Asistente IA|Acceso del navegador|Ajustes|Todo|Vídeos|Audio|Imágenes|En curso|En pausa|Pausar|Reanudar|Reintentar|Preajustes|No hay preajustes disponibles para esta cuenta.|Ejecutar preajuste|Permitir que los asistentes Studio usen Captae|Este permiso controla las herramientas de tu cuenta Studio. No conecta un asistente externo de escritorio.|Registro de operaciones|No hay tareas de asistentes registradas.|Valores de descarga|Tareas simultáneas|Guardar ajustes|Ajustes guardados|Reconocimiento de voz|Ubicación de guardado|Reproducir vista previa|Descargar original|Las vistas previas cargan hasta 32 MB. Los originales mayores se descargan por separado.|Selecciona una tarea o archivo para ver detalles.|Primeros pasos|Omitir guía|Recopilar medios|Lista de configuración|Usar este enlace|La extensión envía enlaces solo al pulsar. No lee cookies de acceso ni vigila el tráfico de fondo.|Instala la extensión, indica la dirección de Studio y envía un enlace público manualmente. Confírmalo aquí antes de descargar.|Obtener Captae nativo|Filtrar|Interfaz Studio|Asistente Studio|Herramientas Studio disponibles|Cargando medios reales…|Este archivo no se puede previsualizar.|No se pudieron leer los ajustes. No se modificó la configuración existente.|Recorte preciso por fotograma|Leer información|Página de origen|Etapa actual|No hay registros coincidentes.|Abrir biblioteca|Acción no disponible para esta tarea.|Descargar el primer archivo|Procesar un archivo|Comprobar herramientas|Autorizar herramientas IA',
 de: 'KI-Assistent|Browseranbindung|Einstellungen|Alle|Videos|Audio|Bilder|In Bearbeitung|Pausiert|Pausieren|Fortsetzen|Erneut versuchen|Vorlagen|Keine Vorlagen für dieses Konto verfügbar.|Vorlage starten|Studio-Assistenten Captae erlauben|Diese Berechtigung gilt für Werkzeuge Ihres Studio-Kontos und verbindet keinen externen Desktop-Assistenten.|Aktivitätsprotokoll|Keine Assistentenaufgaben erfasst.|Downloadvorgaben|Parallele Aufgaben|Speichern|Vorgaben gespeichert|Spracherkennung|Speicherort|Vorschau abspielen|Original herunterladen|Vorschauen laden bis zu 32 MB. Größere Originale lassen sich separat herunterladen.|Eine Aufgabe oder Datei für Details auswählen.|Erste Schritte|Anleitung überspringen|Medien sammeln|Einrichtungsliste|Diesen Link verwenden|Die Erweiterung sendet Links nur nach einem Klick. Sie liest keine Anmelde-Cookies und überwacht keinen Hintergrundverkehr.|Erweiterung installieren, Studio-Adresse eintragen und einen öffentlichen Link manuell senden. Hier vor dem Download bestätigen.|Native Captae-App beziehen|Filtern|Studio-Oberfläche|Studio-Assistent|Verfügbare Studio-Werkzeuge|Echte Medien werden geladen…|Vorschau für diese Datei nicht verfügbar.|Vorgaben konnten nicht geladen werden. Bestehende Einstellungen bleiben erhalten.|Bildgenau schneiden|Medieninfos lesen|Quellseite|Aktueller Schritt|Keine passenden Einträge.|Bibliothek öffnen|Aktion für diese Aufgabe nicht verfügbar.|Erstes Medium laden|Ein Medium bearbeiten|Serverwerkzeuge prüfen|KI-Werkzeuge erlauben',
 pt: 'Assistente IA|Acesso do navegador|Definições|Tudo|Vídeos|Áudio|Imagens|Em curso|Em pausa|Pausar|Retomar|Tentar novamente|Predefinições|Sem predefinições disponíveis para esta conta.|Executar predefinição|Permitir que assistentes Studio usem Captae|Esta permissão controla as ferramentas da conta Studio e não liga um assistente de ambiente de trabalho externo.|Registo de operações|Sem tarefas de assistentes registadas.|Valores de transferência|Tarefas simultâneas|Guardar|Preferências guardadas|Reconhecimento de voz|Local de armazenamento|Reproduzir prévia|Transferir original|As prévias carregam até 32 MB. Os originais maiores podem ser transferidos à parte.|Selecione uma tarefa ou ficheiro para ver detalhes.|Começar|Ignorar guia|Recolher conteúdos|Lista de configuração|Usar este link|A extensão só envia um link quando clica. Não lê cookies de início de sessão nem monitoriza tráfego de fundo.|Instale a extensão, indique o endereço Studio e envie manualmente um link público. Confirme aqui antes de transferir.|Obter Captae nativo|Filtrar|Interface Studio|Assistente Studio|Ferramentas Studio disponíveis|A carregar conteúdos reais…|Prévia indisponível para este ficheiro.|Não foi possível ler as preferências. As definições existentes foram mantidas.|Recorte preciso por fotograma|Ler informações|Página de origem|Etapa atual|Sem registos correspondentes.|Abrir biblioteca|Ação indisponível para esta tarefa.|Transferir o primeiro ficheiro|Processar um ficheiro|Verificar ferramentas|Autorizar ferramentas IA',
 ru: 'ИИ-помощник|Доступ из браузера|Настройки|Все|Видео|Аудио|Изображения|В работе|Приостановлено|Пауза|Продолжить|Повторить|Пресеты|Для аккаунта нет доступных пресетов.|Запустить пресет|Разрешить помощникам Studio использовать Captae|Разрешение управляет инструментами аккаунта Studio и не подключает внешнего помощника на компьютере.|Журнал операций|Задач помощника пока нет.|Параметры загрузки|Параллельные задачи|Сохранить|Настройки сохранены|Распознавание речи|Место сохранения|Воспроизвести|Скачать оригинал|Предпросмотр загружает до 32 МБ. Крупные оригиналы можно скачать отдельно.|Выберите задачу или файл для просмотра сведений.|Начало работы|Пропустить руководство|Собрать медиа|Список настройки|Использовать ссылку|Расширение отправляет ссылку только по нажатию. Оно не читает cookies входа и не отслеживает фоновый трафик.|Установите расширение, укажите адрес Studio и вручную отправьте общедоступную ссылку. Подтвердите её здесь до скачивания.|Получить нативный Captae|Фильтр|Интерфейс Studio|Помощник Studio|Доступные инструменты Studio|Загрузка реального медиа…|Предпросмотр этого файла недоступен.|Не удалось прочитать настройки. Существующие настройки не изменены.|Покадровая обрезка|Прочитать сведения|Исходная страница|Текущий этап|Совпадений нет.|Открыть библиотеку|Действие недоступно для задачи.|Загрузить первый файл|Обработать файл|Проверить инструменты|Разрешить инструменты ИИ',
 ar: 'مساعد الذكاء الاصطناعي|الوصول من المتصفح|الإعدادات|الكل|فيديو|صوت|صور|قيد التنفيذ|متوقفة مؤقتاً|إيقاف مؤقت|استئناف|إعادة المحاولة|الإعدادات المسبقة|لا توجد إعدادات مسبقة متاحة لهذا الحساب.|تشغيل الإعداد المسبق|السماح لمساعدي Studio باستخدام Captae|يتحكم هذا الإذن بأدوات حساب Studio ولا يربط مساعداً خارجياً على سطح المكتب.|سجل العمليات|لا توجد مهام مسجلة للمساعد.|إعدادات التنزيل الافتراضية|المهام المتزامنة|حفظ الإعدادات|تم حفظ الإعدادات|التعرف على الكلام|مكان الحفظ|تشغيل المعاينة|تنزيل الأصل|تحمل المعاينات حتى 32 ميغابايت. يمكن تنزيل الأصول الأكبر بشكل منفصل.|حدد مهمة أو ملفاً لعرض التفاصيل.|البدء|تخطي الدليل|بدء جمع الوسائط|قائمة الإعداد|استخدام هذا الرابط|ترسل الإضافة الرابط عند النقر فقط. ولا تقرأ ملفات تعريف الارتباط للدخول أو تراقب حركة الخلفية.|ثبّت الإضافة وأدخل عنوان Studio ثم أرسل رابطاً عاماً يدوياً. أكّده هنا قبل بدء التنزيل.|الحصول على تطبيق Captae الأصلي|تصفية|واجهة Studio|مساعد Studio|أدوات Studio المتاحة|جار تحميل وسائط حقيقية…|المعاينة غير متاحة لهذا الملف.|تعذرت قراءة الإعدادات. لم تتغير الإعدادات الحالية.|قص بدقة الإطار|قراءة معلومات الوسائط|صفحة المصدر|المرحلة الحالية|لا توجد سجلات مطابقة.|فتح المكتبة|الإجراء غير متاح لهذه المهمة.|تنزيل أول ملف|معالجة ملف|فحص أدوات الخادم|تفويض أدوات المساعد',
 tr: 'AI asistanı|Tarayıcı erişimi|Ayarlar|Tümü|Video|Ses|Görseller|Devam ediyor|Duraklatıldı|Duraklat|Sürdür|Yeniden dene|Ön ayarlar|Bu hesap için kullanılabilir ön ayar yok.|Ön ayarı çalıştır|Studio asistanlarının Captae kullanmasına izin ver|Bu izin Studio hesabının araçlarını yönetir; harici masaüstü asistanına bağlantı kurmaz.|İşlem günlüğü|Henüz asistan görevi kaydedilmedi.|İndirme varsayılanları|Eşzamanlı görevler|Ayarları kaydet|Ayarlar kaydedildi|Konuşma tanıma|Kayıt konumu|Önizlemeyi oynat|Orijinali indir|Önizleme en fazla 32 MB yükler. Büyük orijinaller ayrı indirilebilir.|Ayrıntılar için görev veya dosya seçin.|Başlangıç|Rehberi atla|Medya toplamaya başla|Kurulum listesi|Bu bağlantıyı kullan|Uzantı bağlantıyı yalnızca tıkladığınızda gönderir. Giriş çerezlerini okumaz veya arka plan trafiğini izlemez.|Uzantıyı yükleyin, Studio adresini girin ve herkese açık bağlantıyı elle gönderin. İndirmeden önce burada onaylayın.|Yerel Captae uygulamasını al|Filtre|Studio arayüzü|Studio asistanı|Kullanılabilir Studio araçları|Gerçek medya yükleniyor…|Bu dosya önizlenemiyor.|Ayarlar okunamadı. Mevcut ayarlar değiştirilmedi.|Kare hassasiyetinde kırp|Medya bilgisini oku|Kaynak sayfa|Geçerli aşama|Eşleşen kayıt yok.|Kütüphaneyi aç|Bu görevde işlem kullanılamıyor.|İlk dosyayı indir|Bir dosyayı işle|Sunucu araçlarını kontrol et|AI araçlarını yetkilendir'
}
for (const [locale, row] of Object.entries(workspaceRows)) {
  const values = row.split('|')
  if (values.length !== workspaceKeys.length) throw new Error(`Incomplete workspace locale ${locale}: ${values.length}`)
  Object.assign(messages[locale], Object.fromEntries(workspaceKeys.map((key, index) => [key, values[index]])))
}

const editorKeys = ['newPreset', 'presetName', 'addStep', 'deletePreset', 'loadMore', 'size']
const editorLabels = {
  "en": [
    "New preset",
    "Preset name",
    "Add step",
    "Delete preset",
    "Load more",
    "Size"
  ],
  "zh": [
    "新建预设",
    "预设名称",
    "添加步骤",
    "删除预设",
    "加载更多",
    "大小"
  ],
  "zh-TW": [
    "新增預設",
    "預設名稱",
    "新增步驟",
    "刪除預設",
    "載入更多",
    "大小"
  ],
  "ja": [
    "プリセットを作成",
    "プリセット名",
    "手順を追加",
    "プリセットを削除",
    "さらに表示",
    "サイズ"
  ],
  "ko": [
    "프리셋 만들기",
    "프리셋 이름",
    "단계 추가",
    "프리셋 삭제",
    "더 불러오기",
    "크기"
  ],
  "fr": [
    "Nouveau préréglage",
    "Nom du préréglage",
    "Ajouter une étape",
    "Supprimer le préréglage",
    "Afficher plus",
    "Taille"
  ],
  "es": [
    "Nuevo preajuste",
    "Nombre del preajuste",
    "Añadir paso",
    "Eliminar preajuste",
    "Cargar más",
    "Tamaño"
  ],
  "de": [
    "Neue Vorlage",
    "Vorlagenname",
    "Schritt hinzufügen",
    "Vorlage löschen",
    "Mehr laden",
    "Größe"
  ],
  "pt": [
    "Nova predefinição",
    "Nome da predefinição",
    "Adicionar etapa",
    "Eliminar predefinição",
    "Carregar mais",
    "Tamanho"
  ],
  "ru": [
    "Новый пресет",
    "Название пресета",
    "Добавить шаг",
    "Удалить пресет",
    "Загрузить ещё",
    "Размер"
  ],
  "ar": [
    "إعداد مسبق جديد",
    "اسم الإعداد المسبق",
    "إضافة خطوة",
    "حذف الإعداد المسبق",
    "تحميل المزيد",
    "الحجم"
  ],
  "tr": [
    "Yeni ön ayar",
    "Ön ayar adı",
    "Adım ekle",
    "Ön ayarı sil",
    "Daha fazla yükle",
    "Boyut"
  ]
}
for (const [locale, values] of Object.entries(editorLabels)) Object.assign(messages[locale], Object.fromEntries(editorKeys.map((key, index) => [key, values[index]])))

const css = `
*{box-sizing:border-box}[hidden]{display:none!important}.captae{--ink:#252525;--muted:#858585;--line:#e7e7e7;--surface:#f6f6f6;min-height:100vh;background:#f5f5f5;color:var(--ink);font:14px/1.55 Geist,'Helvetica Neue','Noto Sans CJK SC','PingFang SC',sans-serif;color-scheme:light;-webkit-font-smoothing:antialiased}.captae h1,.captae h2,.captae h3,.captae p{margin:0}.captae h1{font-size:25px;letter-spacing:-.05em}.captae h2{font-size:18px;letter-spacing:-.025em;font-weight:600}.captae h3{font-size:14px;font-weight:550}.captae button,.captae input,.captae select{font:inherit}.captae button{border:1px solid #dedede;background:#fff;color:#333;min-height:36px;padding:7px 12px;border-radius:8px;cursor:pointer;transition:background .15s,transform .15s}.captae button:hover:not(:disabled){background:#f0f0f0}.captae button:active:not(:disabled){transform:scale(.98)}.captae button:disabled{opacity:.45;cursor:not-allowed}.captae button.primary{background:#202020;border-color:#202020;color:#fff}.captae button.primary:hover:not(:disabled){background:#414141}.captae .quiet{border-color:transparent;background:transparent;color:#777;font-size:12px;padding:4px 7px;min-height:28px}.captae :is(button,input,select,summary,a):focus-visible{outline:2px solid #777;outline-offset:3px}.captae input,.captae select{min-width:0;width:100%;border:1px solid #dcdcdc;border-radius:8px;padding:9px 10px;background:#fff;color:#333;min-height:39px}.captae input[type=checkbox]{width:16px;min-height:16px;height:16px;accent-color:#292929}.captae label{display:flex;flex-direction:column;gap:5px;color:#777;font-size:12px;min-width:0}.captae .check-label{display:flex;flex-direction:row;align-items:center;gap:10px;font-size:13px;color:#444}.captae .muted{font-size:12px;color:#858585}.captae .path{font:11px/1.6 'Geist Mono','Courier New',monospace;direction:ltr;text-align:start;color:#999;overflow-wrap:anywhere}.captae .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}.shell{display:grid;grid-template-columns:174px minmax(0,1fr);min-height:100vh}.app-sidebar{padding:25px 14px 18px;background:#eeeeed;border-inline-end:1px solid #e1e1e1;display:flex;flex-direction:column;gap:26px}.app-sidebar .brand{padding-inline:9px;display:flex;align-items:center;gap:9px}.brand-mark{width:24px;height:24px;border:5px solid #333;border-inline-end-color:transparent;border-radius:7px;transform:rotate(-10deg)}.app-nav{display:grid;gap:4px}.app-nav button{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:40px;border:0;background:transparent;text-align:start;font-size:13px;padding:9px 11px}.app-nav button[aria-current=page]{background:#ddd;font-weight:550}.nav-count{font-size:10px;color:#999}.sidebar-bottom{margin-top:auto}.guide{padding:13px 11px;border:1px solid #ddd;border-radius:10px;background:#f8f8f8}.guide h3{font-size:12px}.guide ol{list-style:none;padding:0;margin:10px 0;display:grid;gap:8px;font-size:11px;color:#888}.guide li{display:flex;gap:7px;align-items:center}.guide li[data-done=true]{color:#444}.guide-mark{width:14px;height:14px;border:1px solid #ccc;border-radius:50%;font-size:9px;text-align:center;line-height:12px}.guide li[data-done=true] .guide-mark{background:#444;color:#fff;border-color:#444}.app-stage{min-width:0;padding:0 23px 24px}.topbar{display:flex;justify-content:space-between;align-items:center;gap:15px;padding:22px 0 20px;border-bottom:1px solid var(--line);min-height:75px}.topbar-actions{display:flex;align-items:center;gap:10px}.status{display:inline-flex;align-items:center;gap:6px;font-size:11px;color:#6b806e}.status:before{content:'';width:6px;height:6px;border-radius:50%;background:currentColor}.status.offline{color:#a06d4f}.content-layout{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:22px;align-items:start;padding-top:22px}.app-stage[data-page=assistant] .content-layout,.app-stage[data-page=browser] .content-layout,.app-stage[data-page=settings] .content-layout{grid-template-columns:1fr}.pages,.page{min-width:0}.page{display:grid;gap:18px}.panel{border:1px solid var(--line);border-radius:12px;padding:19px;background:#fff}.panel-title{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px}.filter-bar{display:flex;gap:4px;flex-wrap:wrap;border-radius:9px;background:#e9e9e9;padding:3px;width:fit-content}.filter-bar button{border:0;background:transparent;border-radius:7px;padding:5px 10px;min-height:30px;font-size:12px;color:#888}.filter-bar button[aria-pressed=true]{background:#fff;color:#333}.job-list{display:grid;gap:10px;min-height:120px}.job-card{padding:15px 16px;border:1px solid var(--line);border-radius:12px;background:#fff;cursor:pointer}.job-card[data-selected=true]{border-color:#aaa}.job-header{display:flex;justify-content:space-between;gap:10px;align-items:start}.job-main{min-width:0}.job-title{font-weight:550;overflow-wrap:anywhere;font-size:13px}.job-meta{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px;font-size:11px;color:#999}.job-actions{display:flex;gap:3px;flex-wrap:wrap;flex:none}.job-progress{display:block;width:100%;height:4px;accent-color:#555;margin:13px 0 6px}.progress-meta{font-size:11px;color:#999;display:flex;gap:10px;flex-wrap:wrap}.job-error{font-size:12px;color:#a35249;overflow-wrap:anywhere;margin-top:8px!important}.empty{padding:35px 21px;text-align:center;border:1px dashed #ddd;border-radius:10px;background:#fafafa;color:#999;font-size:13px;line-height:1.7}.composer{position:sticky;bottom:12px;z-index:3;border:1px solid #d8d8d8;border-radius:15px;padding:16px;background:#fff;box-shadow:0 4px 22px #00000005}.compose-title{font-size:13px!important;color:#777;margin-bottom:8px!important;font-weight:500!important}.download-form{display:grid;grid-template-columns:110px 120px minmax(0,1fr) auto auto;gap:9px;align-items:end}.download-form label:first-child{grid-column:1/-1}.download-form input[type=url]{min-height:44px;border:0;padding:3px 0 12px;border-radius:0;background:transparent;font-size:16px;outline:none}.download-form label:not(:first-child)>span{font-size:10px;color:#aaa}.download-form select{min-height:32px;font-size:11px;background:#f7f7f7;border:0}.download-form button{font-size:12px}.download-form .probe-button{grid-column:4}.server-note{font-size:10px;color:#aaa;margin-top:10px!important}.probe-result{padding-top:13px;margin-top:13px;border-top:1px solid var(--line);display:grid;gap:9px}.quality-list{display:flex;gap:6px;flex-wrap:wrap}.quality-list button{font-size:11px;padding:4px 8px;min-height:28px}.quality-list button[aria-pressed=true]{background:#333;color:#fff}.search-form{display:flex;gap:8px}.search-form input{flex:1}.search-form button{font-size:12px}.asset-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px}.asset-card{position:relative;padding:9px!important;text-align:start;display:flex;flex-direction:column;gap:8px;border:1px solid #e4e4e4!important;border-radius:11px!important;background:#fff!important;overflow:hidden}.asset-card[aria-pressed=true]{border-color:#777!important;background:#fafafa!important}.asset-thumb{height:115px;width:100%;border-radius:7px;background:#f1f1f1;display:grid;place-items:center;color:#aaa;font-size:12px;overflow:hidden}.asset-thumb img{width:100%;height:100%;object-fit:cover}.asset-title{font-size:12px;font-weight:550;line-height:1.45;width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.asset-mark{font-size:10px;color:#aaa;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}.asset-card .muted{font-size:10px}.selection-number{position:absolute;top:15px;inset-inline-end:15px;width:20px;height:20px;border-radius:50%;background:#333;color:#fff;font-size:10px;display:grid;place-items:center}.selected-bar{display:flex;justify-content:space-between;gap:10px;align-items:center}.inspect-panel{background:#fff;border:1px solid var(--line);border-radius:12px;padding:18px;position:sticky;top:14px;min-width:0;display:grid;gap:17px;max-height:calc(100vh - 55px);overflow:auto}.inspect-panel .empty{padding:30px 10px}.detail-heading{display:flex;justify-content:space-between;gap:10px;align-items:start}.detail-heading h3{font-size:14px;overflow-wrap:anywhere}.detail-section{display:grid;gap:10px;padding-top:15px;border-top:1px solid var(--line)}.detail-meta{display:grid;grid-template-columns:auto minmax(0,1fr);gap:7px 13px;font-size:11px}.detail-meta dt{color:#999}.detail-meta dd{margin:0;overflow-wrap:anywhere}.process-fields,.settings-form{display:grid;gap:13px}.process-fields .row,.settings-form .row{display:grid;grid-template-columns:1fr 1fr;gap:10px}.selection-list{margin:0;padding-inline-start:18px;color:#999;font-size:11px}.media-player{display:grid;gap:9px}.media-player video,.media-player img{width:100%;max-height:260px;object-fit:contain;background:#f0f0f0;border-radius:8px}.media-player audio{width:100%}.media-buttons{display:flex;gap:6px;flex-wrap:wrap}.media-buttons button{font-size:11px}.notice{padding:10px 12px;border-radius:7px;background:#f1f1ef;color:#85816f;font-size:12px;line-height:1.6}.error-banner{padding:12px 14px;border:1px solid #ecd5d2;border-radius:8px;background:#fbefed;color:#9a5047;font-size:13px;display:flex;justify-content:space-between;gap:10px;margin-top:15px;overflow-wrap:anywhere}.file-row{display:grid;gap:7px;padding:11px 0;border-top:1px solid var(--line);font-size:12px}.file-actions{display:flex;gap:5px;flex-wrap:wrap}.file-actions button{font-size:11px}.captae pre{font:11px/1.6 'Geist Mono','Courier New',monospace;white-space:pre-wrap;overflow-wrap:anywhere;max-height:250px;overflow:auto;background:#f7f7f7;border:1px solid #eee;padding:12px;border-radius:7px}.two-column{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(240px,1fr);gap:18px;align-items:start}.stack{display:grid;gap:17px}.tool-list{display:flex;gap:6px;flex-wrap:wrap}.tool-chip{border:1px solid #e5e5e5;background:#fafafa;border-radius:6px;padding:4px 7px;font-size:10px;color:#888}.preset-list{display:grid;gap:12px}.preset-card{padding:15px;border:1px solid #e5e5e5;border-radius:10px;background:#fafafa;display:grid;gap:10px}.preset-card ol{padding-inline-start:18px;margin:0;font-size:12px;color:#888}.preset-card button{font-size:12px}.dependency{padding:8px 0;border-bottom:1px solid #eee;display:flex;justify-content:space-between;gap:12px;font-size:12px}.dependency.missing{color:#9d7b54}.captae a{color:#4e6c89;text-decoration:none}.captae a:hover{text-decoration:underline}.browser-steps{padding-inline-start:18px;color:#888;font-size:13px;line-height:1.8}.panel p+p{margin-top:12px}.settings-form{max-width:690px}.settings-form button{justify-self:start}.speech-block{padding-top:16px;border-top:1px solid var(--line)}@media(max-width:1200px){.shell{grid-template-columns:150px minmax(0,1fr)}.app-stage{padding-inline:18px}.content-layout{grid-template-columns:minmax(0,1fr) 265px;gap:16px}.download-form{grid-template-columns:100px 110px minmax(0,1fr) auto}.download-form .probe-button{grid-column:3}.download-form .primary{grid-column:4}.asset-grid{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}.two-column{grid-template-columns:1fr}}@media(max-width:980px){.content-layout{grid-template-columns:1fr}.inspect-panel{position:relative;top:auto;max-height:none}.download-form{grid-template-columns:110px 130px minmax(0,1fr) auto auto}.download-form .probe-button{grid-column:4}.download-form .primary{grid-column:5}.composer{bottom:5px}}@media(max-width:620px){.shell{grid-template-columns:1fr}.app-sidebar{padding:15px 13px;gap:13px;border-inline-end:0;border-bottom:1px solid var(--line)}.app-sidebar .brand{padding-inline:0}.app-sidebar h1{font-size:22px}.app-nav{display:flex;gap:4px;overflow:auto}.app-nav button{white-space:nowrap;flex:none;font-size:12px;padding:7px 9px;min-height:34px}.sidebar-bottom{display:none}.app-stage{padding-inline:13px}.topbar{padding:15px 0;min-height:62px}.topbar h2{font-size:17px}.status{font-size:10px}.content-layout{padding-top:15px}.download-form{grid-template-columns:1fr 1fr;gap:9px}.download-form .probe-button{grid-column:1}.download-form .primary{grid-column:2}.download-form input[type=url]{font-size:14px}.composer{padding:13px}.job-header{display:block}.job-actions{margin-top:8px}.asset-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.asset-thumb{height:105px}.two-column{grid-template-columns:1fr}.filter-bar{width:100%}.filter-bar button{flex:1;padding-inline:6px;font-size:11px}.panel{padding:16px}.guide{margin-top:10px}.mobile-guide{display:block!important}.mobile-guide[hidden]{display:none!important}}@media(min-width:621px){.mobile-guide{display:none}}@media(prefers-reduced-motion:reduce){.captae *{animation:none!important;transition:none!important}}
`

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag)
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null) continue
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value)
    else if (key === 'class') node.className = value
    else if (key === 'text') node.textContent = value
    else if (['value', 'checked', 'disabled', 'hidden'].includes(key)) node[key] = value
    else node.setAttribute(key, String(value))
  }
  node.append(...(Array.isArray(children) ? children : [children]).filter(child => child !== null && child !== undefined))
  return node
}
function localeFor(value) {
  const requested = String(value || 'en').replaceAll('_', '-').toLowerCase()
  return Object.keys(messages).find(key => key.toLowerCase() === requested) || (Object.hasOwn(messages, requested.split('-')[0]) ? requested.split('-')[0] : 'en')
}
function publicUrl(value) {
  const target = new URL(String(value).trim())
  if (!['http:', 'https:'].includes(target.protocol) || target.username || target.password) throw new Error('invalid URL')
  return target.href
}
const activeStates = new Set(['queued', 'running', 'paused'])
const operations = ['convert', 'trim', 'concat', 'subtitle', 'share_video', 'library_add_tag', 'library_set_category']
const formats = ['mp4', 'mkv', 'webm', 'mp3', 'm4a', 'wav']
const conversionFormats = ['mp4', 'mkv', 'webm', 'mov', 'mp3', 'm4a', 'wav', 'flac', 'ogg', 'gif']
const resolutions = ['best', '2160', '1440', '1080', '720', '480', '360']
const downloadLimit = 512 * 1024 * 1024
const previewLimit = 32 * 1024 * 1024

/** @param {HTMLElement} root @param {import('@ekko-studio/plugin-sdk').ClientContext} ctx */
export function mount(root, ctx) {
  const locale = localeFor(ctx.locale)
  const t = messages[locale]
  const state = {
    page: 'download', status: null, assets: [], jobs: [], presets: [], preferences: null,
    selected: [], inspectedAsset: null, inspectedTask: null, query: '', type: '', jobFilter: 'active',
    kind: 'convert', busy: false, disposed: false, libraryTruncated: false, libraryCount: null, jobsTruncated: false,
    featureErrors: {}, probe: null, probing: false,
    form: { format: 'mp4', startTime: '0', endTime: '10', mute: false, precise: true, source: 'platform', language: '', subtitleFormat: 'srt', tags: '', category: '' },
  }
  const objectUrls = new Set()
  const revokeTimers = new Set()
  const thumbnailUrls = new Map()
  const thumbnailRequests = new Set()
  let localStorage
  try { localStorage = root.ownerDocument.defaultView.localStorage } catch { /* Storage may be disabled by the browser. */ }
  const guideKey = `captae:onboarding:v1:${ctx.identity?.userId || 'anonymous'}`
  let guideSkipped = false
  try { guideSkipped = localStorage?.getItem(guideKey) === '1' } catch { /* In-memory guide remains usable. */ }
  root.lang = locale
  root.dir = locale === 'ar' ? 'rtl' : 'ltr'
  const app = el('main', { class: 'captae', 'aria-label': `Captae · ${t.workbench}` })
  root.replaceChildren(el('style', { text: css }), app)
  const button = (text, handler, attrs = {}) => el('button', { type: 'button', text, onclick: handler, ...attrs })
  const hint = text => el('p', { class: 'muted', text })
  const label = (text, input, attrs = {}) => el('label', attrs, [el('span', { text }), input])
  function select(name, options, value, onChange) {
    const node = el('select', { name, onchange: onChange }, options.map(item => {
      const [id, text] = Array.isArray(item) ? item : [item, item.toUpperCase()]
      return el('option', { value: id, text })
    }))
    node.value = value
    return node
  }
  const panel = (title, children, attrs = {}) => el('section', { class: 'panel', ...attrs }, [el('div', { class: 'panel-title' }, [el('h3', { text: title })]), ...children])
  function stopError() { return Object.assign(new Error('View no longer active'), { code: 'VIEW_CLOSED' }) }
  async function rpc(name, input = null) {
    if (state.disposed) throw stopError()
    const response = await ctx.rpc.call(name, input)
    if (state.disposed) throw stopError()
    return response
  }
  const errors = el('div', { 'aria-live': 'polite' })
  function showError(error) {
    if (state.disposed || error?.code === 'VIEW_CLOSED') return
    errors.replaceChildren(el('div', { class: 'error-banner', role: 'alert' }, [el('span', { text: `${t.error}: ${error?.message || String(error)}` }), button('×', () => errors.replaceChildren(), { class: 'quiet', 'aria-label': t.close })]))
  }
  const nav = el('nav', { class: 'app-nav', 'aria-label': t.workbench })
  const guides = [el('div', { class: 'guide' }), el('div', { class: 'guide mobile-guide' })]
  const sidebar = el('aside', { class: 'app-sidebar' }, [el('div', { class: 'brand' }, [el('span', { class: 'brand-mark', 'aria-hidden': true }), el('h1', { text: 'Captae' })]), nav, el('div', { class: 'sidebar-bottom' }, [guides[0]])])
  const title = el('h2', { text: t.download }), statusNode = el('span')
  const refreshButton = button(t.refresh, () => void refresh(true), { class: 'quiet' })
  const stage = el('section', { class: 'app-stage', 'data-page': 'download' })
  const pageContent = el('div', { class: 'pages' })
  const detail = el('aside', { class: 'inspect-panel', 'aria-label': t.details })
  stage.append(el('div', { class: 'topbar' }, [title, el('div', { class: 'topbar-actions' }, [statusNode, refreshButton])]), errors, el('div', { class: 'content-layout' }, [pageContent, detail]))
  app.append(el('div', { class: 'shell' }, [sidebar, stage]))
  const pages = Object.fromEntries(['download', 'library', 'assistant', 'browser', 'settings'].map(name => {
    const node = el('section', { class: `page ${name}-page`, 'data-page-content': name, hidden: name !== 'download', 'aria-label': t[name] })
    pageContent.append(node)
    return [name, node]
  }))
  const navButtons = new Map()
  for (const name of Object.keys(pages)) {
    const count = el('span', { class: 'nav-count', 'aria-hidden': true })
    const control = button('', () => navigate(name), { 'data-nav': name })
    control.append(el('span', { text: t[name] }), count)
    nav.append(control)
    navButtons.set(name, { control, count })
  }
  function navigate(page) {
    state.page = page
    stage.dataset.page = page
    title.textContent = t[page]
    for (const [name, node] of Object.entries(pages)) node.hidden = name !== page
    for (const [name, item] of navButtons) {
      if (name === page) item.control.setAttribute('aria-current', 'page')
      else item.control.removeAttribute('aria-current')
    }
    detail.hidden = !['download', 'library'].includes(page)
    if (page === 'library') { state.inspectedTask = null; state.inspectedAsset = state.selected.length === 1 ? state.selected[0] : null; renderLibrary(); renderDetail() }
    if (page === 'download') renderDetail()
    if (page === 'assistant') renderAssistant()
    if (page === 'settings') renderSettings()
    if (page === 'browser') renderBrowser()
  }
  function renderGuide() {
    const checks = [
      [t.onboardingTools, Boolean(state.status?.ready)],
      [t.onboardingDownload, state.jobs.some(job => job.kind === 'download' && job.state === 'done')],
      [t.onboardingProcess, state.jobs.some(job => operations.includes(job.kind) && job.state === 'done')],
      [t.onboardingAssistant, state.preferences?.assistant === true],
    ]
    const done = checks.filter(([, complete]) => complete).length
    for (const guide of guides) {
      guide.hidden = guideSkipped || done === checks.length
      guide.replaceChildren(el('h3', { text: `${t.setup} · ${done}/${checks.length}` }), el('ol', {}, checks.map(([text, complete]) => el('li', { 'data-done': complete }, [el('span', { class: 'guide-mark', text: complete ? '✓' : '', 'aria-hidden': true }), text]))), button(t.skip, () => {
        guideSkipped = true
        try { localStorage?.setItem(guideKey, '1') } catch { /* A blocked storage policy must not prevent skipping. */ }
        renderGuide()
      }, { class: 'quiet' }))
    }
  }
  function filters(values, current, handler) {
    return el('div', { class: 'filter-bar', 'aria-label': t.filter }, values.map(([id, text]) => button(text, () => handler(id), { 'aria-pressed': String(current === id), 'data-filter': id })))
  }
  const jobFilters = el('div')
  const jobList = el('div', { class: 'job-list', 'aria-live': 'polite' })
  const jobInfo = el('div')
  const statusError = el('div')
  const urlInput = el('input', { type: 'url', required: true, name: 'url', placeholder: 'https://…', maxlength: 8192, dir: 'ltr', oninput: () => { state.probe = null; renderProbe() } })
  let composerEdited = false
  const formatInput = select('format', formats, 'mp4', () => { composerEdited = true })
  const qualityOptions = resolutions.map(value => [value, value === 'best' ? t.best : `${value}p`])
  const resolutionInput = select('resolution', qualityOptions, 'best', () => { composerEdited = true })
  function setResolution(value) {
    if (value !== 'best' && !/^[1-9]\d{0,3}$/.test(value)) return
    if (![...resolutionInput.options].some(option => option.value === value)) resolutionInput.append(el('option', { value, text: `${value}p` }))
    resolutionInput.value = value
  }
  const downloadSubmit = el('button', { type: 'submit', class: 'primary', text: t.add })
  const probeButton = button(t.inspect, () => void probe(), { class: 'probe-button' })
  const probeResult = el('div')
  const downloadForm = el('form', { class: 'download-form', onsubmit: event => {
    event.preventDefault()
    let url
    try { url = publicUrl(urlInput.value) } catch { showError(new Error(t.invalidUrl)); return }
    void start('download', { url, format: formatInput.value, resolution: resolutionInput.value })
  } }, [label(t.url, urlInput), label(t.format, formatInput), label(t.resolution, resolutionInput), probeButton, downloadSubmit])
  pages.download.append(guides[1], statusError, jobFilters, jobList, jobInfo, el('section', { class: 'composer download-box' }, [el('h3', { class: 'compose-title', text: t.download }), downloadForm, probeResult, el('p', { class: 'server-note', text: t.server })]))
  const incomingUrl = ctx.location?.query?.url
  if (typeof incomingUrl === 'string') {
    try { urlInput.value = publicUrl(incomingUrl) } catch { /* Query parameters never start work or bypass URL checks. */ }
  }
  async function probe() {
    if (state.probing) return
    let url
    try { url = publicUrl(urlInput.value) } catch { showError(new Error(t.invalidUrl)); return }
    state.probing = true
    probeButton.disabled = true
    try {
      const info = await rpc('probe', { url })
      if (publicUrl(urlInput.value) === url) { state.probe = info; renderProbe() }
    } catch (error) { showError(error) }
    finally { state.probing = false; if (!state.disposed) probeButton.disabled = !state.status?.ready }
  }
  function renderProbe() {
    const info = state.probe
    if (!info) { probeResult.replaceChildren(); return }
    const qualities = Array.isArray(info.qualities) ? info.qualities : []
    probeResult.replaceChildren(el('div', { class: 'probe-result' }, [el('strong', { text: info.title || t.inspect }), hint([info.site, info.duration ? `${info.duration} s` : '', info.size ? humanBytes(info.size) : ''].filter(Boolean).join(' · ')), el('div', { class: 'quality-list' }, qualities.map(item => {
      const height = String(item.height || '')
      return button([item.label, item.bytes ? humanBytes(item.bytes) : ''].filter(Boolean).join(' · '), () => { setResolution(height); composerEdited = true; renderProbe() }, { disabled: !/^[1-9]\d{0,3}$/.test(height), 'aria-pressed': String(resolutionInput.value === height) })
    }))]))
  }
  const libraryFilters = el('div'), libraryList = el('div', { class: 'asset-grid', 'aria-live': 'polite' }), libraryInfo = el('div'), selectionBar = el('div', { class: 'selected-bar' })
  const searchInput = el('input', { type: 'search', name: 'q', placeholder: t.search, 'aria-label': t.search, maxlength: 300 })
  pages.library.append(el('form', { class: 'search-form', onsubmit: event => { event.preventDefault(); state.query = searchInput.value.trim(); void loadLibrary().catch(showError) } }, [searchInput, el('button', { type: 'submit', text: t.search })]), libraryFilters, selectionBar, libraryList, libraryInfo)
  const assistantContent = el('div'), browserContent = el('div'), settingsContent = el('div')
  pages.assistant.append(assistantContent)
  pages.browser.append(browserContent)
  pages.settings.append(settingsContent)
  function humanBytes(value) {
    const bytes = Number(value)
    if (!Number.isFinite(bytes) || bytes < 0) return ''
    if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1)} GB`
    if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`
    if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`
    return `${bytes} B`
  }
  function assetId(asset) { return Number(asset.id ?? asset.asset_id) }
  function assetName(asset) { return String(asset.title || `#${assetId(asset)}`) }
  function selectedAssets() { return state.selected.map(id => state.assets.find(item => assetId(item) === id) || { id }) }
  function metadataList(asset) {
    return [asset.fmt || asset.format, asset.res || asset.resolution, asset.dur || (asset.durS ?? asset.duration ? `${Number(asset.durS ?? asset.duration).toFixed(1)} s` : ''), typeof asset.size === 'string' ? asset.size : humanBytes(asset.bytes ?? asset.size)].filter(Boolean)
  }
  function setBusy(value) {
    state.busy = value
    downloadSubmit.disabled = value || !state.status?.ready
    downloadSubmit.textContent = value ? t.loading : t.add
    probeButton.disabled = state.probing || !state.status?.ready
    const submit = detail.querySelector('.process-fields button[type=submit]')
    if (submit) submit.disabled = value || !state.status?.ready || !state.selected.length
  }
  function renderStatus() {
    const s = state.status
    statusNode.replaceChildren(el('span', { class: `status${s?.ready ? '' : ' offline'}`, text: s ? s.ready ? t.ready : t.offline : t.loading }))
    statusError.replaceChildren(...(s && !s.ready ? [el('div', { class: 'notice', text: s.message || t.offline })] : []))
    setBusy(state.busy)
    renderGuide()
    if (state.page === 'settings') renderSettings()
  }
  function renderNavigation() {
    navButtons.get('download').count.textContent = state.jobs.filter(job => activeStates.has(job.state)).length || ''
    navButtons.get('library').count.textContent = Number.isSafeInteger(state.libraryCount) ? String(state.libraryCount) : state.assets.length ? `${state.assets.length}${state.libraryTruncated ? '+' : ''}` : ''
  }
  function jobTitle(job) {
    return String(job.progress?.title || job.result?.title || (job.args?.asset_id ? state.assets.find(asset => assetId(asset) === job.args.asset_id)?.title : '') || job.args?.url || t[job.kind] || job.kind)
  }
  function progressNodes(job) {
    const progress = job.progress || {}
    const nodes = []
    if (activeStates.has(job.state)) {
      const percent = Number(progress.percent)
      nodes.push(el('progress', { class: 'job-progress', max: 100, 'aria-label': t.active, ...(Number.isFinite(percent) ? { value: Math.max(0, Math.min(100, percent)) } : {}) }))
    }
    const pieces = []
    if (Number.isFinite(progress.percent)) pieces.push(`${Math.round(progress.percent)}%`)
    if (Number.isFinite(progress.bytes)) pieces.push(`${humanBytes(progress.bytes)}${Number.isFinite(progress.total) ? ` / ${humanBytes(progress.total)}` : ''}`)
    if (progress.speed) pieces.push(typeof progress.speed === 'number' ? `${humanBytes(progress.speed)}/s` : String(progress.speed))
    if (progress.eta !== undefined) pieces.push(`ETA ${progress.eta}${typeof progress.eta === 'number' ? ' s' : ''}`)
    const phases = { probe: t.inspect, pick: t.resolution, dl: t.download, merge: t.concat, post: t.process, done: t.done }
    if (progress.phase) pieces.push(phases[progress.phase] || String(progress.phase))
    if (pieces.length) nodes.push(el('div', { class: 'progress-meta' }, pieces.map(text => el('span', { text }))))
    return nodes
  }
  function taskControls(job) {
    const actions = el('div', { class: 'job-actions' })
    const allowed = Array.isArray(job.actions) ? new Set(job.actions) : null
    const add = (action, text) => {
      if (allowed && !allowed.has(action)) return
      actions.append(button(text, async event => {
        event.stopPropagation()
        const control = event.currentTarget
        control.disabled = true
        try {
          const response = await rpc('task-action', { id: job.id, action })
          if (response.ok !== true) throw new Error(t.controlsUnavailable)
          if (response.id) state.inspectedTask = response.id
          await loadJobs()
          if (state.inspectedTask) await inspectTask(state.inspectedTask, false)
        } catch (error) { showError(error) }
        finally { if (control.isConnected) control.disabled = false }
      }, { class: 'quiet', 'data-task-action': action }))
    }
    if (job.state === 'running' || job.state === 'queued') add('pause', t.pause)
    if (job.state === 'paused') add('resume', t.resume)
    if (['failed', 'cancelled', 'interrupted'].includes(job.state)) add('retry', t.retry)
    if (activeStates.has(job.state)) add('cancel', t.cancel)
    return actions
  }
  function renderJobs() {
    const groups = { active: activeStates, done: new Set(['done']), failed: new Set(['failed', 'cancelled', 'interrupted']) }
    const options = [['active', t.active], ['done', t.done], ['failed', t.failed], ['all', t.all]]
    jobFilters.replaceChildren(filters(options.map(([id, text]) => [id, `${text} ${state.jobs.filter(job => !groups[id] || groups[id].has(job.state)).length}`]), state.jobFilter, id => { state.jobFilter = id; renderJobs() }))
    const visible = state.jobs.filter(job => !groups[state.jobFilter] || groups[state.jobFilter].has(job.state))
    jobList.replaceChildren(...(visible.length ? visible.map(job => {
      const open = button(jobTitle(job), event => { event.stopPropagation(); void inspectTask(job.id) }, { class: 'quiet job-title', 'aria-label': `${t.details}: ${jobTitle(job)}` })
      const card = el('article', { class: 'job-card', 'data-state': job.state, 'data-selected': state.inspectedTask === job.id, onclick: () => void inspectTask(job.id) }, [el('div', { class: 'job-header' }, [el('div', { class: 'job-main' }, [open, el('div', { class: 'job-meta' }, [el('span', { text: t[job.state] || job.state }), el('span', { text: t[job.kind] || job.kind }), el('span', { text: job.origin === 'assistant' ? t.originAssistant : job.origin === 'studio' ? t.originStudio : '' })])]), taskControls(job)]), ...progressNodes(job)])
      if (job.error) card.append(el('p', { class: 'job-error', text: job.error }))
      return card
    }) : [el('div', { class: 'empty', text: state.jobs.length ? t.noMatch : t.emptyTasks })]))
    jobInfo.replaceChildren(...(state.jobsTruncated ? [hint(t.more)] : []))
    renderNavigation()
  }
  async function inspectTask(id, focus = true) {
    state.inspectedTask = id
    state.inspectedAsset = null
    renderJobs()
    const local = state.jobs.find(job => job.id === id)
    if (local) renderTaskDetail(local)
    try {
      const task = await rpc('details', { id })
      if (state.inspectedTask !== id) return
      renderTaskDetail(task)
      if (focus && matchMedia('(max-width: 980px)').matches) detail.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } catch (error) { showError(error) }
  }
  function renderTaskDetail(task) {
    if (state.disposed) return
    releasePlayer()
    detail.replaceChildren(el('div', { class: 'detail-heading' }, [el('h3', { text: jobTitle(task) }), button('×', closeDetail, { class: 'quiet', 'aria-label': t.close })]), hint(`${t[task.kind] || task.kind} · ${t[task.state] || task.state}`), taskControls(task), ...progressNodes(task))
    if (task.error) detail.append(el('p', { class: 'job-error', text: task.error }))
    const resultId = Number(task.result?.asset_id || task.args?.asset_id)
    if (Number.isSafeInteger(resultId) && resultId > 0) detail.append(button(t.openLibrary, () => { state.selected = [resultId]; void inspectAsset(resultId); navigate('library') }))
    const output = el('section', { class: 'detail-section' }, [el('h3', { text: t.files }), hint(t.path)])
    const files = Array.isArray(task.result?.artifacts) ? task.result.artifacts : []
    if (!files.length) output.append(hint(t.noFiles))
    for (const file of files) if (file && typeof file.path === 'string') output.append(artifactRow(task.id, file))
    detail.append(output, el('details', {}, [el('summary', { text: t.result }), el('pre', { dir: 'ltr', text: JSON.stringify({ args: task.args, result: task.result || {} }, null, 2) })]))
  }
  function closeDetail() {
    state.inspectedTask = null
    state.inspectedAsset = null
    releasePlayer()
    renderJobs()
    renderDetail()
  }
  let playerUrl = null
  function releasePlayer() {
    const media = detail.querySelector('video,audio')
    if (media) {
      media.pause()
      media.removeAttribute('src')
      media.load()
    }
    if (playerUrl) { URL.revokeObjectURL(playerUrl); objectUrls.delete(playerUrl); playerUrl = null }
  }
  function renderLibrary() {
    libraryFilters.replaceChildren(filters([['', t.all], ['video', t.video], ['audio', t.audio], ['image', t.image]], state.type, value => { state.type = value; void loadLibrary().catch(showError) }))
    libraryList.replaceChildren(...(state.assets.length ? state.assets.map(asset => {
      const id = assetId(asset), index = state.selected.indexOf(id)
      const thumbnail = el('span', { class: 'asset-thumb', 'data-thumbnail-id': id }, [el('span', { text: t[asset.type] || asset.type || t.preview })])
      const cached = thumbnailUrls.get(id)
      if (cached) thumbnail.replaceChildren(el('img', { src: cached, alt: '', loading: 'lazy' }))
      const control = button('', () => {
        state.selected = index < 0 ? [...state.selected, id] : state.selected.filter(item => item !== id)
        if (state.selected.length === 1) void inspectAsset(state.selected[0])
        else { state.inspectedAsset = null; state.inspectedTask = null; renderDetail() }
        renderLibrary()
      }, { class: 'asset-card', 'aria-pressed': String(index >= 0), 'aria-label': `${assetName(asset)} · ${metadataList(asset).join(' · ')}`, disabled: asset.exists === false || !Number.isSafeInteger(id) || id < 1 })
      control.append(thumbnail, el('strong', { class: 'asset-title', text: assetName(asset) }), el('span', { class: 'asset-mark', text: [asset.src || asset.source, asset.fmt || asset.format].filter(Boolean).join(' · ') }), el('span', { class: 'muted', text: metadataList(asset).slice(1).join(' · ') }))
      if (index >= 0) control.append(el('span', { class: 'selection-number', text: String(index + 1), 'aria-hidden': true }))
      if (!cached && state.page === 'library' && asset.exists !== false) queueThumbnail(id, thumbnail)
      return control
    }) : [el('div', { class: 'empty', text: state.query || state.type ? t.noMatch : t.empty })]))
    libraryInfo.replaceChildren(...(state.libraryTruncated ? [button(t.loadMore, async event => { const control = event.currentTarget; control.disabled = true; try { await loadLibrary(true) } catch (error) { showError(error); if (control.isConnected) control.disabled = false } }, { 'data-load-more': true })] : []))
    selectionBar.replaceChildren(hint(`${state.selected.length} ${t.selected}`), button(t.clear, () => { state.selected = []; state.inspectedAsset = null; renderLibrary(); renderDetail() }, { class: 'quiet', disabled: !state.selected.length }))
    renderNavigation()
  }
  const thumbnailQueue = []
  let thumbnailWorkers = 0
  function queueThumbnail(id, target) {
    if (thumbnailRequests.has(id)) return
    thumbnailRequests.add(id)
    thumbnailQueue.push({ id, target })
    void workThumbnails()
  }
  async function workThumbnails() {
    if (thumbnailWorkers >= 3 || state.disposed) return
    thumbnailWorkers++
    try {
      while (thumbnailQueue.length && !state.disposed) {
        const { id, target } = thumbnailQueue.shift()
        if (state.page !== 'library') { thumbnailRequests.delete(id); continue }
        try {
          const file = await readFileChunks('asset-file', { assetId: id, kind: 'thumbnail' }, 2 * 1024 * 1024, () => !state.disposed)
          if (!/^image\/(png|jpeg|webp|gif)$/i.test(file.mime)) throw new Error(t.previewFailed)
          const url = URL.createObjectURL(file.blob)
          objectUrls.add(url); thumbnailUrls.set(id, url)
          for (const current of libraryList.querySelectorAll(`[data-thumbnail-id="${id}"]`)) current.replaceChildren(el('img', { src: url, alt: '', loading: 'lazy' }))
        } catch { if (target.isConnected) target.title = t.previewFailed }
      }
    } finally { thumbnailWorkers-- }
  }
  async function inspectAsset(id) {
    state.inspectedAsset = id
    state.inspectedTask = null
    const cached = state.assets.find(asset => assetId(asset) === id)
    if (cached) renderAssetDetail(cached)
    try {
      const asset = await rpc('asset', { assetId: id })
      if (state.inspectedAsset === id) renderAssetDetail(asset)
    } catch (error) {
      if (!cached) showError(error)
    }
  }
  function renderAssetDetail(asset) {
    releasePlayer()
    const id = assetId(asset)
    detail.replaceChildren(el('div', { class: 'detail-heading' }, [el('h3', { text: assetName(asset) }), button('×', closeDetail, { class: 'quiet', 'aria-label': t.close })]))
    const player = el('div', { class: 'media-player' })
    const loadPreview = button(t.preview, async event => {
      const control = event.currentTarget
      control.disabled = true
      try {
        player.replaceChildren(hint(t.previewLoading))
        const file = await readFileChunks('asset-file', { assetId: id, kind: 'preview' }, previewLimit, () => player.isConnected && state.inspectedAsset === id)
        releasePlayer()
        playerUrl = URL.createObjectURL(file.blob); objectUrls.add(playerUrl)
        let media
        if (/^video\//.test(file.mime)) media = el('video', { src: playerUrl, controls: true, playsinline: true, preload: 'metadata', 'aria-label': assetName(asset) })
        else if (/^audio\//.test(file.mime)) media = el('audio', { src: playerUrl, controls: true, preload: 'metadata', 'aria-label': assetName(asset) })
        else if (/^image\/(png|jpeg|webp|gif)$/.test(file.mime)) media = el('img', { src: playerUrl, alt: assetName(asset) })
        else throw new Error(t.previewFailed)
        media.addEventListener('error', () => { if (player.isConnected) player.replaceChildren(hint(t.previewFailed)) }, { once: true })
        player.replaceChildren(media)
      } catch (error) { if (error.code !== 'VIEW_CLOSED' && player.isConnected) player.replaceChildren(hint(`${t.previewFailed} ${error.message}`)) }
      finally { if (control.isConnected) control.disabled = false }
    })
    const download = button(t.original, event => void downloadFile('asset-file', { assetId: id, kind: 'original' }, event.currentTarget))
    detail.append(player, el('div', { class: 'media-buttons' }, [loadPreview, download]), hint(t.previewLimit))
    const meta = el('dl', { class: 'detail-meta' })
    for (const [name, value] of [[t.format, asset.fmt || asset.format], [t.resolution, asset.res || asset.resolution], [t.size, typeof asset.size === 'string' ? asset.size : humanBytes(asset.bytes ?? asset.size)], [t.tags, Array.isArray(asset.tags) ? asset.tags.join(', ') : ''], [t.category, asset.category]]) {
      if (value !== undefined && value !== null && value !== '') meta.append(el('dt', { text: name }), el('dd', { text: String(value) }))
    }
    detail.append(meta)
    if (asset.path) detail.append(serverPath(asset.path))
    const source = asset.page || asset.url
    if (source) {
      try { detail.append(el('a', { href: publicUrl(source), target: '_blank', rel: 'noopener noreferrer', text: t.sourcePage })) } catch { /* Never turn untrusted metadata into an unsafe link. */ }
    }
    detail.append(processPanel())
  }
  function renderDetail() {
    if (state.inspectedTask) {
      const task = state.jobs.find(item => item.id === state.inspectedTask)
      if (task) { renderTaskDetail(task); return }
    }
    if (state.inspectedAsset) {
      const asset = state.assets.find(item => assetId(item) === state.inspectedAsset)
      if (asset) { renderAssetDetail(asset); return }
    }
    releasePlayer()
    detail.replaceChildren(...(state.selected.length ? [processPanel()] : [el('div', { class: 'empty', text: t.selectTask })]))
  }
  function bound(key, attrs = {}) {
    return el('input', { name: key, value: state.form[key], ...attrs, oninput: event => { state.form[key] = event.target.value } })
  }
  function processPanel() {
    const operation = select('kind', operations.map(kind => [kind, t[kind]]), state.kind, event => { state.kind = event.target.value; renderDetail() })
    operation.setAttribute('aria-label', t.process)
    const form = el('form', { class: 'process-fields', onsubmit: event => { event.preventDefault(); void processSelection() } }, [operation])
    form.append(el('ol', { class: 'selection-list', 'aria-label': t.order }, selectedAssets().map(asset => el('li', { text: assetName(asset) }))))
    if (state.kind === 'convert') form.append(label(t.format, select('format', conversionFormats, state.form.format, event => { state.form.format = event.target.value })))
    if (state.kind === 'trim') {
      form.append(el('div', { class: 'row' }, [label(t.startTime, bound('startTime', { type: 'number', min: 0, step: 'any', required: true })), label(t.endTime, bound('endTime', { type: 'number', min: 0, step: 'any', required: true }))]), hint(t.seconds))
      for (const key of ['mute', 'precise']) form.append(el('label', { class: 'check-label' }, [el('input', { type: 'checkbox', checked: state.form[key], onchange: event => { state.form[key] = event.target.checked } }), t[key]]))
    }
    if (state.kind === 'concat') form.append(hint(t.order))
    if (state.kind === 'subtitle') {
      form.append(label(t.source, select('source', [['platform', t.platform], ['auto', t.auto]], state.form.source, event => { state.form.source = event.target.value })), label(t.format, select('subtitleFormat', ['srt', 'vtt', 'txt'], state.form.subtitleFormat, event => { state.form.subtitleFormat = event.target.value })), label(t.language, bound('language', { placeholder: t.optional, maxlength: 35, pattern: '[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*', dir: 'ltr' })))
      if (speechMissing()) form.append(hint(t.degraded))
    }
    if (state.kind === 'library_add_tag') form.append(label(t.tags, bound('tags', { maxlength: 100, required: true })))
    if (state.kind === 'library_set_category') form.append(label(t.category, bound('category', { placeholder: t.emptyCategory, maxlength: 100 })))
    form.append(el('button', { type: 'submit', class: 'primary', text: state.busy ? t.loading : t.start, disabled: state.busy || !state.status?.ready || !state.selected.length }))
    return el('section', { class: 'detail-section' }, [el('h3', { text: t.process }), form])
  }
  async function processSelection() {
    const ids = [...state.selected], kind = state.kind, f = { ...state.form }
    if (kind === 'concat' ? ids.length < 2 || ids.length > 20 : ids.length !== 1) { showError(new Error(kind === 'concat' ? `${t.two} (2–20)` : t.one)); return }
    let args = kind === 'concat' ? { inputs: ids } : { asset_id: ids[0] }
    if (kind === 'concat' && selectedAssets().some(asset => asset.type && asset.type !== 'video')) { showError(new Error(t.two)); return }
    if (kind === 'convert') args.format = f.format
    if (kind === 'trim') {
      const first = Number(f.startTime), last = Number(f.endTime)
      if (!f.startTime.trim() || !f.endTime.trim() || !Number.isFinite(first) || !Number.isFinite(last) || first < 0 || last <= first) { showError(new Error(t.invalidTime)); return }
      args = { ...args, start: String(first), end: String(last), mute: f.mute, precise: f.precise }
    }
    if (kind === 'subtitle') { args = { ...args, source: f.source, format: f.subtitleFormat }; if (f.language.trim()) args.language = f.language.trim() }
    if (kind === 'library_add_tag') args.tag = f.tags.trim()
    if (kind === 'library_set_category') args.category = f.category.trim()
    await start(kind, args)
  }
  async function readFileChunks(method, input, limit, alive = () => !state.disposed, progress = () => {}) {
    const chunks = []
    let offset = 0, total = null, metadata
    do {
      if (!alive()) throw stopError()
      metadata = await rpc(method, { ...input, offset })
      if (!Number.isSafeInteger(metadata.total) || metadata.total < 0 || metadata.total > limit) throw new Error(limit <= previewLimit ? t.previewLimit : t.limit)
      if (total !== null && total !== metadata.total) throw new Error('File changed during transfer')
      total = metadata.total
      if (typeof metadata.base64 !== 'string') throw new Error('Invalid file chunk')
      const raw = atob(metadata.base64)
      const bytes = Uint8Array.from(raw, char => char.charCodeAt(0))
      if (!Number.isSafeInteger(metadata.offset) || metadata.offset !== offset + bytes.length || (!metadata.eof && !bytes.length)) throw new Error('Invalid next byte offset')
      offset = metadata.offset
      if (offset > total) throw new Error('File chunk exceeded its declared size')
      chunks.push(bytes)
      progress(total ? offset / total : 1)
    } while (!metadata.eof)
    if (offset !== total) throw new Error('Incomplete file transfer')
    if (!alive()) throw stopError()
    return { blob: new Blob(chunks, { type: metadata.mime || 'application/octet-stream' }), name: metadata.name || 'captae-output', mime: metadata.mime || 'application/octet-stream', size: total }
  }
  async function downloadFile(method, input, control, preview = null) {
    const original = control.textContent
    control.disabled = true
    try {
      const file = await readFileChunks(method, input, preview ? 1024 * 1024 : downloadLimit, () => control.isConnected, fraction => { control.textContent = `${t.loading} ${Math.round(fraction * 100)}%` })
      if (preview) { preview.textContent = await file.blob.text(); preview.hidden = false; return }
      const url = URL.createObjectURL(file.blob)
      objectUrls.add(url)
      const anchor = el('a', { href: url, download: file.name, rel: 'noopener' })
      app.append(anchor); anchor.click(); anchor.remove()
      const timer = setTimeout(() => { URL.revokeObjectURL(url); objectUrls.delete(url); revokeTimers.delete(timer) }, 1000)
      revokeTimers.add(timer)
    } catch (error) { showError(error) }
    finally { if (control.isConnected) { control.disabled = false; control.textContent = original } }
  }
  function artifactRow(taskId, file) {
    const input = { taskId, path: file.path }
    const controls = el('div', { class: 'file-actions' }, [button(t.fetch, event => void downloadFile('artifact', input, event.currentTarget), { disabled: Number(file.size) > downloadLimit })])
    const row = el('div', { class: 'file-row' }, [el('strong', { text: file.name || file.path.split(/[\\/]/).at(-1) }), serverPath(file.path), controls])
    if (Number.isSafeInteger(file.size) && file.size <= 1024 * 1024 && (/^text\//i.test(file.mime || '') || /\.(srt|vtt|txt|md|json)$/i.test(file.path))) {
      const preview = el('pre', { hidden: true, dir: 'auto' })
      controls.append(button(t.viewText, event => void downloadFile('artifact', input, event.currentTarget, preview)))
      row.append(preview)
    }
    if (Number(file.size) > downloadLimit) row.append(hint(t.limit))
    return row
  }
  function serverPath(path) {
    return el('details', { class: 'server-path' }, [el('summary', { class: 'muted', text: t.path }), el('p', { class: 'path', text: String(path) })])
  }
  function speechMissing() { return state.status?.dependencies.some(item => /whisper|speech/i.test(item.name) && !item.available) }
  async function savePreferences(preferences) {
    const output = await rpc('save-preferences', preferences)
    if (output.ok !== true) throw new Error(t.error)
    state.preferences = { ...preferences }
    formatInput.value = preferences.format
    setResolution(preferences.resolution)
    renderGuide()
    ctx.ui.notify(t.settingsSaved, 'success')
  }
  function renderSettings() {
    const prefs = state.preferences
    const children = []
    if (!prefs) children.push(el('div', { class: 'notice', text: state.featureErrors.preferences ? `${t.preferencesUnavailable} ${state.featureErrors.preferences}` : t.loading }))
    else {
      const format = select('default-format', formats, prefs.format)
      const resolution = select('default-resolution', qualityOptions, prefs.resolution)
      const parallel = select('parallel', [1, 2, 3, 4].map(value => [String(value), String(value)]), String(prefs.parallel))
      const assistant = el('input', { type: 'checkbox', name: 'assistant', checked: prefs.assistant })
      const save = el('button', { type: 'submit', class: 'primary', text: t.save })
      children.push(panel(t.defaults, [el('form', { class: 'settings-form', onsubmit: async event => {
        event.preventDefault(); save.disabled = true
        try { await savePreferences({ format: format.value, resolution: resolution.value, parallel: Number(parallel.value), assistant: assistant.checked }) }
        catch (error) { showError(error) }
        finally { if (save.isConnected) save.disabled = false }
      } }, [el('div', { class: 'row' }, [label(t.format, format), label(t.resolution, resolution)]), label(t.parallel, parallel), el('label', { class: 'check-label' }, [assistant, t.authorization]), hint(t.authorizationHint), save])]))
    }
    const tools = (state.status?.dependencies || []).map(item => el('div', { class: `dependency${item.available ? '' : ' missing'}` }, [el('span', { text: item.name }), el('span', { text: item.available ? item.version || t.ready : t.unavailable })]))
    children.push(panel(t.tools, [...tools, ...(state.status?.platform ? [hint(state.status.platform)] : [])], { class: 'panel dependencies' }))
    children.push(panel(t.storage, [hint(t.path), el('p', { class: 'path', text: state.status?.dataDir || t.loading })]))
    children.push(panel(t.speech, [el('p', { class: speechMissing() ? 'notice' : 'muted', text: speechMissing() ? t.degraded : state.status ? t.ready : t.loading }), el('a', { href: 'https://github.com/sol1560/Captae', target: '_blank', rel: 'noopener noreferrer', text: t.upstream })]))
    settingsContent.replaceChildren(el('div', { class: 'stack' }, children))
  }
  function renderAssistant() {
    const authorization = el('input', { type: 'checkbox', name: 'assistant-access', checked: state.preferences?.assistant === true, disabled: !state.preferences, onchange: async event => {
      const control = event.target
      control.disabled = true
      try { await savePreferences({ ...state.preferences, assistant: control.checked }) }
      catch (error) { showError(error); control.checked = state.preferences?.assistant === true }
      finally { if (control.isConnected) control.disabled = !state.preferences }
    } })
    const access = panel(t.assistant, [el('label', { class: 'check-label' }, [authorization, t.authorization]), hint(t.authorizationHint)])
    const toolNames = ['download', 'library_query', ...operations, 'preset_run']
    const tools = panel(t.mcpTools, [hint(t.server), el('div', { class: 'tool-list' }, toolNames.map(name => el('span', { class: 'tool-chip', text: `captae / ${name}` })))])
    const log = el('div', { class: 'stack', 'data-assistant-log': true })
    populateAssistantLog(log)
    const presets = panel(t.presets, [presetList(), presetEditor()])
    assistantContent.replaceChildren(el('div', { class: 'two-column' }, [el('div', { class: 'stack' }, [access, tools, panel(t.activity, [log])]), presets]))
  }
  function populateAssistantLog(log) {
    const tasks = state.jobs.filter(job => job.origin === 'assistant')
    log.replaceChildren(...(tasks.length ? tasks.map(task => el('article', { class: 'job-card' }, [
      button(jobTitle(task), () => { navigate('download'); void inspectTask(task.id) }, { class: 'quiet job-title' }),
      el('div', { class: 'job-meta' }, [el('span', { text: t[task.kind] || task.kind }), el('span', { text: t[task.state] || task.state }), el('span', { text: new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' }).format(new Date(task.createdAt)) })]),
      ...(task.error ? [el('p', { class: 'job-error', text: task.error })] : []),
    ])) : [el('div', { class: 'empty', text: t.noActivity })]))
  }
  function renderAssistantActivity() {
    const log = assistantContent.querySelector('[data-assistant-log]')
    if (log) populateAssistantLog(log)
  }
  function presetList() {
    const list = el('div', { class: 'preset-list' })
    if (!state.presets.length) list.append(hint(state.featureErrors.presets || t.noPresets))
    for (const preset of state.presets) {
      const target = el('input', { type: 'url', placeholder: 'https://…', maxlength: 8192, dir: 'ltr', value: urlInput.value, 'aria-label': t.url })
      const run = button(t.runPreset, async event => {
        const control = event.currentTarget
        let args
        if (state.selected.length === 1) args = { name: preset.name, asset_id: state.selected[0] }
        else {
          try { args = { name: preset.name, url: publicUrl(target.value) } }
          catch { showError(new Error(state.selected.length > 1 ? t.one : t.invalidUrl)); return }
        }
        control.disabled = true
        try { await start('preset_run', args) }
        finally { if (control.isConnected) control.disabled = !preset.available }
      }, { disabled: !preset.available || !state.status?.ready })
      const card = el('article', { class: 'preset-card' }, [el('h3', { text: preset.name }), ...(preset.description ? [hint(preset.description)] : []), el('ol', {}, (preset.steps || []).map(step => el('li', { text: typeof step === 'string' ? step : String(step.label || step.type || step.step || '') }))), ...(preset.available === false ? [hint(preset.reason || t.unavailable)] : []), state.selected.length === 1 ? hint(`${t.selected}: ${assetName(selectedAssets()[0])}`) : label(t.url, target), run])
      if (preset.custom === true) card.append(button(t.deletePreset, async event => {
        const control = event.currentTarget
        control.disabled = true
        try { await rpc('delete-preset', { name: preset.name }); await loadPresets(); renderAssistant() }
        catch (error) { showError(error); if (control.isConnected) control.disabled = false }
      }, { class: 'quiet' }))
      list.append(card)
    }
    return list
  }
  function presetEditor() {
    const editor = el('details', { class: 'detail-section' }, [el('summary', { text: t.newPreset })])
    const name = el('input', { name: 'preset-name', required: true, maxlength: 80, 'aria-label': t.presetName })
    const steps = [{ kind: 'convert', args: { format: 'mp4' } }]
    const stepList = el('div', { class: 'stack' })
    const add = button(t.addStep, () => { if (steps.length < 5) { steps.push({ kind: 'convert', args: { format: 'mp4' } }); renderSteps() } })
    function renderSteps() {
      add.disabled = steps.length >= 5
      stepList.replaceChildren(...steps.map((step, index) => {
        const kind = select(`preset-step-${index}`, ['convert', 'trim', 'subtitle', 'share_video'].map(value => [value, t[value]]), step.kind, event => {
          step.kind = event.target.value
          step.args = step.kind === 'convert' ? { format: 'mp4' } : step.kind === 'trim' ? { start: '0', end: '10', precise: true } : step.kind === 'subtitle' ? { source: 'platform', format: 'srt' } : {}
          renderSteps()
        })
        kind.setAttribute('aria-label', `${t.process} ${index + 1}`)
        const fields = [kind]
        if (step.kind === 'convert') fields.push(label(t.format, select(`preset-format-${index}`, conversionFormats, step.args.format, event => { step.args.format = event.target.value })))
        if (step.kind === 'trim') for (const key of ['start', 'end']) fields.push(label(key === 'start' ? t.startTime : t.endTime, el('input', { type: 'number', min: 0, step: 'any', required: true, value: step.args[key], oninput: event => { step.args[key] = event.target.value } })))
        if (step.kind === 'subtitle') fields.push(label(t.source, select(`preset-source-${index}`, [['platform', t.platform], ['auto', t.auto]], step.args.source, event => { step.args.source = event.target.value })), label(t.format, select(`preset-subtitle-${index}`, ['srt', 'vtt', 'txt'], step.args.format, event => { step.args.format = event.target.value })))
        fields.push(button(t.clear, () => { steps.splice(index, 1); renderSteps() }, { class: 'quiet', disabled: steps.length <= 1 }))
        return el('div', { class: 'preset-card' }, fields)
      }))
    }
    const submit = el('button', { type: 'submit', class: 'primary', text: t.save })
    const form = el('form', { class: 'settings-form', onsubmit: async event => {
      event.preventDefault(); submit.disabled = true
      try {
        await rpc('save-preset', { name: name.value.trim(), steps: steps.map(step => ({ kind: step.kind, args: { ...step.args } })) })
        await loadPresets(); ctx.ui.notify(t.settingsSaved, 'success'); renderAssistant()
      } catch (error) { showError(error) }
      finally { if (submit.isConnected) submit.disabled = false }
    } }, [label(t.presetName, name), stepList, add, submit])
    renderSteps(); editor.append(form)
    return editor
  }
  function renderBrowser() {
    const input = el('input', { type: 'url', name: 'browser-url', maxlength: 8192, required: true, placeholder: 'https://…', value: urlInput.value, dir: 'ltr' })
    const receive = el('form', { class: 'settings-form', onsubmit: event => {
      event.preventDefault()
      try { urlInput.value = publicUrl(input.value); state.probe = null; renderProbe(); navigate('download'); urlInput.focus() }
      catch { showError(new Error(t.invalidUrl)) }
    } }, [label(t.url, input), el('button', { type: 'submit', class: 'primary', text: t.importLink })])
    browserContent.replaceChildren(el('div', { class: 'stack' }, [panel(t.browser, [el('p', { text: t.browserHint }), el('p', { class: 'muted', text: t.browserSteps }), el('p', {}, [el('a', { href: 'https://github.com/thursdaycapital/ekko-studio-plugin-captae/tree/main/browser-companion', target: '_blank', rel: 'noopener noreferrer', text: t.setup })])]), panel(t.importLink, [receive]), panel(t.upstream, [hint(t.authorizationHint), el('a', { href: 'https://github.com/sol1560/Captae', target: '_blank', rel: 'noopener noreferrer', text: t.upstream })])]))
  }
  async function start(kind, args) {
    if (state.busy) return
    setBusy(true); errors.replaceChildren()
    try {
      const response = await rpc('start', { kind, args })
      if (state.disposed) return
      ctx.ui.notify(t.saved, 'success')
      state.jobFilter = 'active'
      state.inspectedTask = response.id
      state.inspectedAsset = null
      await loadJobs()
      navigate('download')
      if (response.id) await inspectTask(response.id, false)
    } catch (error) { showError(error) }
    finally { if (!state.disposed) { setBusy(false); if (state.page === 'library') renderDetail() } }
  }
  let librarySequence = 0
  async function loadLibrary(more = false) {
    const sequence = ++librarySequence
    const response = await rpc('library', { q: state.query, limit: 60, offset: more ? state.assets.length : 0, ...(state.type ? { type: state.type } : {}) })
    if (sequence !== librarySequence) return
    state.assets = more ? [...new Map([...state.assets, ...response.items].map(asset => [assetId(asset), asset])).values()] : response.items
    state.libraryCount = Number.isSafeInteger(response.count) ? response.count : null
    state.libraryTruncated = response.truncated
    renderLibrary()
  }
  let loadingJobs = false
  async function loadJobs() {
    if (loadingJobs || state.disposed) return
    loadingJobs = true
    try {
      const response = await rpc('jobs')
      const old = new Map(state.jobs.map(job => [job.id, job]))
      const changed = JSON.stringify(state.jobs) !== JSON.stringify(response.items) || state.jobsTruncated !== response.truncated
      state.jobs = response.items
      state.jobsTruncated = response.truncated
      if (changed) {
        renderJobs(); renderGuide()
        const selected = state.jobs.find(job => job.id === state.inspectedTask)
        if (selected && JSON.stringify(old.get(selected.id)) !== JSON.stringify(selected)) renderTaskDetail(selected)
        if (state.page === 'assistant') renderAssistantActivity()
      }
      if (state.jobs.some(job => job.state === 'done' && old.get(job.id)?.state !== 'done')) await loadLibrary()
    } finally { loadingJobs = false }
  }
  async function loadPreferences() {
    try {
      const response = await rpc('preferences')
      state.preferences = response
      delete state.featureErrors.preferences
      if (!composerEdited) { formatInput.value = response.format; setResolution(response.resolution) }
      renderGuide()
      if (state.page === 'settings') renderSettings()
      if (state.page === 'assistant') renderAssistant()
    } catch (error) { if (error.code !== 'VIEW_CLOSED') state.featureErrors.preferences = error.message || t.preferencesUnavailable }
  }
  async function loadPresets() {
    try {
      const response = await rpc('presets')
      state.presets = response.items
      delete state.featureErrors.presets
    } catch (error) { if (error.code !== 'VIEW_CLOSED') state.featureErrors.presets = error.message || t.unavailable }
  }
  let refreshing = false
  async function refresh(manual = false) {
    if (refreshing || state.disposed) return
    refreshing = true; refreshButton.disabled = true
    if (manual) errors.replaceChildren()
    try {
      const results = await Promise.allSettled([rpc('status').then(value => { state.status = value; renderStatus() }), loadLibrary(), loadJobs(), loadPreferences(), loadPresets()])
      for (const result of results) if (result.status === 'rejected') showError(result.reason)
      if (state.disposed) return
      renderGuide()
      if (state.page === 'assistant') renderAssistant()
      if (state.page === 'settings') renderSettings()
    } finally { if (!state.disposed) refreshButton.disabled = false; refreshing = false }
  }
  navigate('download'); renderStatus(); renderJobs(); renderLibrary(); renderDetail(); renderGuide(); void refresh()
  const poll = setInterval(() => { if (!document.hidden && !state.disposed) void loadJobs().catch(showError) }, 2500)
  const cleanup = () => {
    if (state.disposed) return
    state.disposed = true
    ctx.signal.removeEventListener('abort', cleanup)
    clearInterval(poll)
    for (const timer of revokeTimers) clearTimeout(timer)
    revokeTimers.clear()
    thumbnailQueue.length = 0
    releasePlayer()
    for (const url of objectUrls) URL.revokeObjectURL(url)
    objectUrls.clear(); thumbnailUrls.clear(); root.replaceChildren()
  }
  ctx.signal.addEventListener('abort', cleanup, { once: true })
  ctx.lifecycle.add(cleanup)
  return cleanup
}
