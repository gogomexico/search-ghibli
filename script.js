const searchBtn = document.getElementById('searchBtn');
const searchInput = document.getElementById('searchInput');
const resultContainer = document.getElementById('resultContainer');

// APIデータを保持するキャッシュ用変数
let cachedFilms = null;

// Ghibli APIデータ取得（キャッシュ対応）
async function fetchGhibliFilms() {
    if (cachedFilms) return cachedFilms;

    const response = await fetch('https://ghibliapi.vercel.app/films');
    let films = await response.json();

    // 間違いの修正
    films = films.map(film => {
        if (film.title === "Princess Mononoke") {
            film.description = film.description.replace(/Ainu tribe/g, "Emishi tribe");
        }
        return film;
    });

    // 追加
    const missingFilms = [
        {
            id: "nausicaa-id",
            title: "Nausicaä of the Valley of the Wind",
            original_title: "風の谷のナウシカ",
            director: "Hayao Miyazaki",
            release_date: "1984",
            image: "https://www.ghibli.jp/images/nausicaa.jpg",
            description: "Set on Earth a thousand years after the collapse of an advanced civilization, the story follows Nausicaä—a girl from the 'Valley of the Wind,' a land surrounded by the 'Sea of ​​Corruption' (a forest of giant, toxic fungi) and colossal insects—as she struggles to coexist with nature while becoming embroiled in conflicts between humans.",
            jaDescription: "高度な文明が滅びた1000年後の地球を舞台に、毒を放つ巨大な菌類の森「腐海（ふかい）」と巨大な蟲（むし）に囲まれた「風の谷」の少女ナウシカが、人間同士の争いに巻き込まれながらも自然と共生しようと奮闘する物語です。"
        },
        {
        id: "how-do-you-live-2023",
        title: "The Boy and the Heron",
        original_title: "君たちはどう生きるか",
        director: "Hayao Miyazaki",
        release_date: "2023",
        image: "https://www.ghibli.jp/images/kimitachi.jpg",
        description: "A young boy named Mahito yearning for his mother ventures into a world shared by the living and the dead. There, death comes to an end, and life finds a new beginning. A semi-autobiographical fantasy about life, death, and creation, in tribute to friendship.",
        jaDescription: "太平洋戦争中、母を亡くした少年・牧眞人は、父の再婚相手となった叔母の夏子と共に郊外の屋敷へ移り住む。複雑な思いを抱える眞人の前に人間の言葉を話すサギ男が現れ、異世界へと誘われていく。生と死が表裏一体となった不思議な世界で、眞人は自身の生き方を模索する冒険に出る。"
    }
    ];

    cachedFilms = [...films, ...missingFilms];

    return cachedFilms;
}

// ひらがな→カタカナ
function hiraToKana(str) {
    return str.replace(/[\u3041-\u3096]/g, ch =>
        String.fromCharCode(ch.charCodeAt(0) + 0x60)
    );
}

// 英語→日本語
async function translateToJa(text) {
    try {
        console.log("翻訳中");
        // 500文字制限対策：安全のため450文字に切り詰める
        const trimmedText = text.length > 450 ? text.substring(0, 450) + "..." : text;

        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(trimmedText)}&langpair=en|ja`;
        const res = await fetch(url);
        const data = await res.json();
        return data.responseData.translatedText;
    } catch (e) {
        console.error("翻訳エラー:", e);
        return text;
    }
}

// 検索結果表示
async function displayFilms(filteredFilms) {
    const filmsWithJa = await Promise.all(
        filteredFilms.map(async (film) => {
            const jaDescription = await translateToJa(film.description);
            return { ...film, jaDescription };
        })
    );
    resultContainer.innerHTML = '';

    filmsWithJa.forEach(film => {
        const filmCard = document.createElement('div');

        filmCard.innerHTML = `
            <div class="film_card_wrapper">
                <h2>${film.title} (${film.original_title})</h2>
                <div class="film_img">
                    <img src="${film.image}" alt="${film.title}" width="400">
                </div>
                <div class="film_description">
                    <p><strong>監督 : </strong> ${film.director}</p>
                    <p><strong>公開年 : </strong> ${film.release_date}年</p>
                    <p><strong>あらすじ : </strong>${film.jaDescription}</p>
                    <p>${film.description}</p>
                    <hr>
                </div>
            </div>
        `;
        resultContainer.appendChild(filmCard);
    });
}

// 検索処理本体
async function runSearch() {
    const startTime = performance.now();

    // 検索結果表示時、一覧は表示しない
    const allImgs = document.getElementById('allImgs');
    if (allImgs) {
        allImgs.style.display = 'none';
    }

    // 小文字に変換
    const keyword = searchInput.value.toLowerCase().trim();
    // カタカナ化
    const keywordKata = hiraToKana(keyword);

    if (!keyword) {
        resultContainer.innerHTML = `
            <div class="loading_box">
                <p>検索ワードを入力してください</p>
            </div>
        `;
        return;
    }

    // 待機画面にランダム名言
    const randomQuote = getRandomQuote();
    resultContainer.innerHTML = `
        <div class="loading_box">
            <p>検索・翻訳中... ⊂(” ° ⩊ ° ”)⊃</p>
            <p class="quote"> ${randomQuote}</p>
        </div>
    `;

    // キャッシュ対応の関数経由でデータ取得
    try {
        const data = await fetchGhibliFilms();

        // 受け取った映画データ一覧（配列）から、キーワードが含まれるものを探す
        const filteredFilms = data.filter(film => {
            const titleEn = film.title ? film.title.toLowerCase() : '';
            const titleJa = film.original_title || '';
            const titleJaKata = hiraToKana(titleJa);

            return titleEn.includes(keyword) ||
                titleJa.includes(keyword) ||
                titleJaKata.includes(keywordKata);
        });

        if (filteredFilms.length === 0) {
            resultContainer.innerHTML = `
                <div class="loading_box">
                    <p>該当する映画が見つかりませんでした。</p>
                </div>
            `;
            return;
        }

        // 画面に描画
        await displayFilms(filteredFilms);

        // 検索・翻訳時間の表示
        const endTime = performance.now();
        const processTime = ((endTime - startTime) / 1000).toFixed(4);

        const timeHeader = document.createElement('div');
        timeHeader.className = 'time_header';
        timeHeader.innerHTML = `<p>---- 検索・翻訳にかかった時間： ${processTime} 秒 ----</p>`;
        resultContainer.insertBefore(timeHeader, resultContainer.firstChild);

    } catch (error) {
        console.error('エラー発生: ', error);
        resultContainer.innerHTML = `
            <div class="loading_box">
                <p>データの取得に失敗しました orz</p>
            </div>
        `;
    }
}

// 検索ボタン押下時のイベント設定
searchBtn.addEventListener('click', runSearch);

// １作品分のカード表示用HTMLを作る（APIの画像を使用）
function createFilmCard(film) {
    const card = document.createElement('div');
    card.className = 'img_card';

    // タイトルのシングルクォート対策
    const safeTitle = film.title.replace(/'/g, "\\'");

    card.innerHTML = `
        <div class="disp_in_top">
            <div class="top_imgs" onclick="searchByTitle('${safeTitle}')" style="cursor: pointer;">
                <img id="img-${film.id}"
                     src="${film.image}" 
                     alt="${film.title}"
                     class="interactive_img">
            </div>
        </div>
    `;
    return card;
}

// 一覧表示ロジック
async function loadTopGallery() {
    const gallery = document.getElementById('allImgs');
    if (!gallery) return;

    try {
        // キャッシュ対応の関数経由でデータ取得
        const films = await fetchGhibliFilms();

        gallery.innerHTML = '';

        // ループで画像表示
        films.forEach(film => {
            const card = createFilmCard(film);
            gallery.appendChild(card);
        });
    } catch (error) {
        console.error('トップギャラリー取得エラー', error);
    }
}

loadTopGallery();

// カードクリック時、検索実行
async function searchByTitle(title) {
    searchInput.value = title;

    await runSearch();
}

// ランダムに1つ名言を取得する関数
function getRandomQuote() {
    const index = Math.floor(Math.random() * ghibliQuotes.length);
    return ghibliQuotes[index];
}

// ジブリの名言リスト
const ghibliQuotes = [
    "「王蟲…森へお帰り。この先はお前の世界ではないのよ。」（風の谷のナウシカ）",
    "「みな、自分だけは誤ちをしないと信じながら、業が業を生み、悲しみが悲しみを作る輪から脱け出せない。」（風の谷のナウシカ）",
    "「多すぎる火は、何も生みやせん。火は森を一日で灰にする。水と風は100年かけて森を育てるんじゃ。」",
    "「見ろ！人がゴミのようだ！」（天空の城ラピュタ）",
    "「40秒で支度しなさい」（天空の城ラピュタ）",
    "「土に根をおろし、風とともに生きよう。種とともに冬をこえ、鳥とともに春を歌おう。どんなに恐ろしい武器を持っても、たくさんのかわいそうなロボットを操っても、土から離れては生きられないのよ」（天空の城ラピュタ）",
    "「バルス！」（天空の城ラピュタ）",
    "「夢だけど、夢じゃなかった！」（となりのトトロ）",
    "「お化け屋敷に住むのが、子供の時から、お父さんの夢だったんだ」（となりのトトロ）",
    "「飛ばねぇ豚はただの豚だ。 」（紅の豚）",
    "「ファシストになるより豚の方がマシさ（紅の豚）」",
    "「生きろ。そなたは美しい」（もののけ姫）",
    "「黙れ小僧！お前にサンが救えるか」（もののけ姫）",
    "「人はいずれ死ぬ。 遅いか早いかだけだ。 肝心なことは、死に食われぬことだ。」（もののけ姫）",
    "「手ェ出すんならしまいまでやれ」（千と千尋の神隠し）",
    "「年をとっていいことは、驚かなくなることね」（ハウルの動く城）",
    "「古いものを壊すことは、過去の記憶を捨てることと同じじゃないのか！人が生きて、死んでいった記憶をないがしろにするということじゃないのか！新しいものばかり飛びついて、歴史を顧みない君たちに、未来などあるか！少数者の意見を聞こうとしない君たちに、民主主義を語る資格はない！」（コクリコ坂から）",
    "「何かを作ることは自分の中に原石を見つけて、時間をかけて磨くことなんだよ。 手間のかかる仕事だ。」（耳を澄ませば）",
    "「夢は便利だ。 どこへでも行ける。」（風たちぬ）",
    "「ちがう、死ぬことが分かっているから、命は大切なんだ。アレンが怖がっているのは、死ぬことじゃないわ。生きることを怖がっているのよ！」（ゲド戦記）",
    "「怖いのはもののけより人間の方だからね。」（もののけ姫）",
    "「人が持つ想いや願い、そういうものをこめて作られたものには、いつしか心が宿る。」（猫の恩返し）",
    "「落ち込んだりもしたけれど、私はげんきです。」（魔女の宅急便）",
];