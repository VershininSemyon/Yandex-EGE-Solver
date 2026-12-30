# EGE Solver для Android

Нативный клиент Kotlin / Jetpack Compose для существующего API Render.
Android 8.0+ (API 26), JDK 17, Android SDK 34, Build Tools 34, Gradle 8.7.
Версии зависимостей закреплены под уже установленное окружение проекта.

## Запуск из Android Studio

Открыть папку `android`, указать SDK в локальном `local.properties` (`sdk.dir=...`).
Перед первой сборкой подготовить локальный reader:

```bash
# Из корня репозитория; frontend зависимости должны быть установлены (npm ci).
cd android
../frontend/node_modules/.bin/vite build --config reader/vite.config.mjs
cp reader/index.html app/src/main/assets/reader/index.html
./gradlew assembleDebug
```

## Release и размещение на сайте

Первичная настройка подписи: `python3 android/scripts/init-signing.py` из корня.
Она уже выполнена в текущей рабочей копии. **Сохранить приватную резервную копию
всей папки `android/.signing`**. Потеря ключа не позволит обновлять установленные
приложения. Папка исключена из Git и Docker context; пароли не печатаются в логах.
Не генерировать другой ключ для следующей версии.

После изменений повысить `code` и при необходимости `name` в
`android/version.properties`, затем из корня выполнить:

```bash
android/scripts/build-release.sh
```

Скрипт упаковывает локальные Markdown/HTML/KaTeX библиотеки, выполняет unit tests,
Android Lint и release сборку. При успехе атомарно заменяет
`frontend/public/ege-solver.apk` и записывает `android-version.json` с версией и SHA-256.
При ошибке существующий APK сохраняется. Артефакты в `public` включаются в Git
и попадают в Docker образ при обычной сборке frontend; Android SDK в Render не нужен.
Сайт публикует `/ege-solver.apk`. Обновление устанавливается пользователем поверх
старой версии: неизменные applicationId и подпись, увеличенный versionCode.

## Устройство приложения

- `data/Api.kt`: HTTPS запросы к существующему `/api`, таймауты и ошибки/429.
- `data/Models.kt`: приведение трёх форматов вариантов к общей модели.
- `ui/SolverViewModel.kt`: состояние экрана, загрузка, счётчик лимита, lifecycle health.
- `ui/SolverApp.kt`: Compose экраны поиска, ответов, инструкции и тем.
- `ui/TaskReader.kt`: отдельный WebView для условия/решения; библиотеки локальные,
  нет нативного JS моста, внешние ссылки открываются браузером.
- `reader/`: исходники отображения. Используют закреплённые зависимости frontend;
  изменять веб интерфейс для этого не нужно. Готовые assets генерируются сборкой.

API не меняется. Health повторяется до двух минут с интервалом 5 секунд после
завершения запроса; пауза приложения отменяет проверки. Обычные запросы вариантов
не повторяются автоматически. Запросы и результаты сохраняются в ViewModel при
повороте, введённые ID дополнительно в SavedStateHandle. Пароль хранится только
в памяти процесса, тема — в SharedPreferences. Результаты не являются офлайн базой.
Картинки заданий загружаются из внешних HTTPS источников, как на сайте.

Авторешение и демонстрационная оплата отсутствуют. Пароль существующего
безлимитного доступа поддерживается. Лимит IP общий с сайтом.

## Проверки

`./gradlew testDebugUnitTest lintRelease` проверяет URL и обработку Retry-After,
компиляцию и Android Lint. `SmokeInstrumentation` дополнительно проверяет
десериализацию всех трёх источников и настоящий WebView (Markdown, KaTeX,
таблица и запрет выполнения скрипта из содержимого задания).
На подключённом тестовом эмуляторе:

```bash
./gradlew assembleDebug assembleDebugAndroidTest
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb install -r app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
adb shell am instrument -w ru.ege.solver.test/ru.ege.solver.SmokeInstrumentation
```

Debug и release имеют разные подписи. При переходе между ними на тестовом
устройстве нужно удалить установленную версию; для обычных обновлений release
удалять приложение не нужно.

Дополнительная проверка упакованного renderer в Chromium (после сборки assets):

```bash
python3 scripts/test-reader.py --browser /path/to/chromium
```

Она использует реальные `index.html`/CSP, JS и CSS из APK assets и проверяет
Markdown, KaTeX, таблицы, запрет выполнения скрипта из текста, HTML и светлый
фон картинок. Эта проверка дополняет, но не заменяет проверку Android WebView.
