import { Card } from '../../components/ui';

const PROVIDERS = [
    {
        name: 'Yandex',
        url: 'https://education.yandex.ru/ege/inf/collections/ecbde317-ebc9-46cc-8443-1d0f284e2ad4/task/1?start=1&from=assignment',
        id: 'ecbde317-ebc9-46cc-8443-1d0f284e2ad4',
    },
    {
        name: 'Kompege',
        url: 'https://kompege.ru/variant?kim=25246763',
        id: '25246763',
    },
    {
        name: 'Shkolkovo',
        url: 'https://3.shkolkovo.online/solve-variant/mPHgPQDJdlNqJMQTklgmcGt/to-start',
        id: 'mPHgPQDJdlNqJMQTklgmcGt',
    },
];

export const Instructions = () => (
    <Card className="fade-in instructions">
        <h2 className="instructions-title">О приложении</h2>

        <section className="instructions-section">
            <h3 className="instructions-section-title">1. Получение ответов</h3>
            <p className="instructions-text">
                Выберите вкладку нужной платформы, вставьте ссылку или ID варианта
                и нажмите «Получить ответы». Можно получить только ответы или
                включить подробности, чтобы посмотреть условия, информацию
                и решения заданий, доступные у источника.
            </p>
            {PROVIDERS.map((provider) => (
                <section key={provider.name} aria-label={provider.name}>
                    <h4 className="instructions-section-title">{provider.name}</h4>
                    <p className="instructions-text">Пример ссылки на вариант:</p>
                    <code className="instructions-code">{provider.url}</code>
                    <p className="instructions-text">Можно вставить только его ID:</p>
                    <code className="instructions-code">{provider.id}</code>
                    <p className="instructions-text">
                        Для {provider.name} доступны получение ответов и просмотр
                        условий, информации и решений заданий, если они есть у источника.
                    </p>
                </section>
            ))}
        </section>

        <section className="instructions-section">
            <h3 className="instructions-section-title">2. Сохранение решений</h3>
            <p className="instructions-text">
                После получения ответов вариант автоматически сохраняется во вкладке
                «Мои решения». В списке указаны платформа, ID варианта, число заданий
                и дата сохранения. Нажмите «Посмотреть», чтобы снова открыть ответы
                и доступные разборы, или «Удалить», чтобы убрать запись из истории.
                Просмотр сохранённых решений не расходует лимит получения ответов.
            </p>
            <p className="instructions-text">
                История привязана к внешнему IP-адресу. В одной сети сайт и приложение
                могут видеть общий список, а при смене сети список может измениться.
                Для просмотра нужен интернет: ответы повторно загружаются у источника.
            </p>
        </section>

        <section className="instructions-section">
            <h3 className="instructions-section-title">3. Авторешение</h3>
            <p className="instructions-text">
                Отправка результатов в Yandex и Kompege доступна через расширение
                EGE Connector только на ноутбуках и ПК. В Chrome на телефоне
                страница chrome://extensions не открывается, поэтому установить
                расширение этим способом и воспользоваться авторешением нельзя.
            </p>
            <div className="instructions-download">
                <a className="btn" href="/ege-connector.zip" download="ege-connector.zip">
                    Скачать EGE Connector
                </a>
            </div>
            <ol className="instructions-list">
                <li>Скачайте ZIP-архив ege-connector.zip и распакуйте его в постоянную папку.</li>
                <li>Откройте <code>chrome://extensions</code> в Chrome на ноутбуке или ПК.</li>
                <li>Включите <strong>Режим разработчика</strong>.</li>
                <li>
                    Нажмите <strong>Загрузить распакованное расширение</strong>
                    {' '}и выберите распакованную папку <code>ege-connector</code>.
                </li>
                <li>
                    Откройте kompege.ru или education.yandex.ru в отдельной вкладке
                    и войдите в аккаунт нужного сервиса.
                </li>
                <li>
                    Получите ответы на сайте EGE Solver, нажмите
                    {' '}<strong>Авторешить и отправить</strong>, укажите время
                    решения и подтвердите отправку.
                </li>
            </ol>
        </section>

        <section className="instructions-section">
            <h3 className="instructions-section-title">4. Мобильное приложение</h3>
            <p className="instructions-text">
                Приложение для Android 8.0 и новее позволяет получать ответы
                Yandex, Kompege и Shkolkovo, смотреть условия, информацию
                и решения заданий. Авторешение в приложении недоступно.
            </p>
            <div className="instructions-download">
                <a className="btn" href="/ege-solver.apk" download="ege-solver.apk">
                    Скачать для Android
                </a>
            </div>
            <p className="instructions-text">
                Откройте скачанный APK и при запросе Android разрешите установку
                для браузера или файлового менеджера. Новые версии устанавливаются
                поверх предыдущих с сохранением настроек.
            </p>
        </section>
    </Card>
);

export default Instructions;
