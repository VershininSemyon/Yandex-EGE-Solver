import { Card } from '../../components/ui';

export const Instructions = () => (
    <Card className="fade-in instructions">
        <h2 className="instructions-title">Инструкция</h2>

        <section className="instructions-section">
            <h3 className="instructions-section-title">Приложение для Android</h3>
            <p className="instructions-text">
                Ответы и разборы Yandex, KomEGE и Школково в отдельном приложении.
                Android 8.0 и новее. Авторешение доступно на сайте с расширением.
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

        <section className="instructions-section">
            <h3 className="instructions-section-title">Yandex</h3>
            <p className="instructions-text">
                Вставьте полную ссылку на вариант или задание, например:
            </p>
            <code className="instructions-code">
                https://education.yandex.ru/ege/inf/collections/ecbde317-ebc9-46cc-8443-1d0f284e2ad4/task/1?start=1&from=assignment
            </code>
            <p className="instructions-text">
                Сервис сам извлечёт ID. При необходимости можно вставить
                только ID из этой ссылки:
            </p>
            <code className="instructions-code">
                ecbde317-ebc9-46cc-8443-1d0f284e2ad4
            </code>
        </section>

        <section className="instructions-section">
            <h3 className="instructions-section-title">Kompege</h3>
            <p className="instructions-text">
                ID варианта Kompege — это значение параметра <code>kim</code>
                {' '}в ссылке:
            </p>
            <code className="instructions-code">
                https://kompege.ru/variant?kim=25223909
            </code>
            <p className="instructions-text">
                Здесь ID варианта — <code>25223909</code>. Можно вставить
                как саму ссылку, так и только число.
            </p>
        </section>

        <section className="instructions-section">
            <h3 className="instructions-section-title">Shkolkovo</h3>
            <p className="instructions-text">
                ID варианта Shkolkovo находится в ссылке после
                {' '}<code>/solve-variant/</code>:
            </p>
            <code className="instructions-code">
                https://3.shkolkovo.online/solve-variant/mPHgPQDJdlNqJMQTklgmcGt/to-start
            </code>
            <p className="instructions-text">
                Здесь ID варианта — <code>mPHgPQDJdlNqJMQTklgmcGt</code>.
                Можно вставить полную ссылку или только этот ID.
            </p>
        </section>

        <section className="instructions-section">
            <h3 className="instructions-section-title">
                Авторешение в Kompege и Yandex
            </h3>
            <p className="instructions-text">
                Для отправки результата в аккаунты Kompege и Yandex Education
                скачайте и установите расширение EGE Connector:
            </p>
            <div className="instructions-download">
                <a
                    className="btn"
                    href="/ege-connector.zip"
                    download="ege-connector.zip"
                >
                    Скачать EGE Connector
                </a>
            </div>
            <ol className="instructions-list">
                <li>
                    Скачайте архив <code>ege-connector.zip</code> по кнопке
                    выше и распакуйте его в постоянную папку.
                </li>
                <li>
                    Откройте страницу <code>chrome://extensions</code>.
                </li>
                <li>
                    Включите <strong>Режим разработчика</strong>.
                </li>
                <li>
                    Нажмите <strong>Загрузить распакованное расширение</strong>
                    {' '}и выберите папку <code>ege-connector</code>,
                    полученную после распаковки архива.
                </li>
                <li>
                    Откройте <code>https://kompege.ru</code> и/или
                    {' '}<code>https://education.yandex.ru</code> в отдельной
                    вкладке и войдите в аккаунт нужного сервиса.
                </li>
            </ol>
            <p className="instructions-text">
                Для Kompege на вкладке <strong>Kompege Вариант</strong> введите
                ID варианта, нажмите <strong>Получить ответы</strong>, а в
                блоке <strong>Авторешение в Kompege</strong> выберите
                {' '}<strong>Авторешить и отправить</strong>. Для Yandex
                на вкладке <strong>Yandex Вариант</strong> введите ID или
                ссылку, получите ответы и в блоке
                {' '}<strong>Авторешение в Yandex</strong> выберите
                {' '}<strong>Авторешить и отправить</strong>. Укажите часы
                и минуты решения и подтвердите отправку. Без авторизации
                на открытой вкладке Kompege или education.yandex.ru отправка
                в соответствующий сервис недоступна.
            </p>
        </section>
    </Card>
);

export default Instructions;
