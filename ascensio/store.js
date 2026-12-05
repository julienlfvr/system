/* Ascensio – achats intégrés (RevenueCat) et fonctions natives.
   À RÉGLER AVANT PUBLICATION : les deux clés API RevenueCat et l'adresse de la politique de confidentialité. */
window.STORE = (function () {
  var CFG = {
    iosKey: 'appl_REMPLACER_PAR_TA_CLE_IOS',
    androidKey: 'goog_REMPLACER_PAR_TA_CLE_ANDROID',
    entPaliers: 'paliers',          // droit débloqué par le Pass Paliers ET par Premium
    entPremium: 'premium',          // droit débloqué par l'abonnement Premium
    privacy: 'https://REMPLACER.github.io/ascensio/confidentialite.html',
    terms: 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/',
    fallback: { paliers: '4,99 €', monthly: '2,99 €', annual: '19,99 €' }
  };
  var C = window.Capacitor;
  var native = !!(C && C.isNativePlatform && C.isNativePlatform());
  var plat = native ? C.getPlatform() : 'web';
  var P = native ? C.Plugins.Purchases : null;
  var demo = !native && /[?&]demo\b/.test(location.search); // test dans un navigateur : index.html?demo
  var ent = { paliers: false, premium: false }, pk = {}, mgmt = null, subs = [], ready = false;

  function emit() { subs.forEach(function (f) { try { f(ent) } catch (e) {} }) }
  function keep() { try { localStorage.setItem(demo ? 'ascensio-demo-ent' : 'ascensio-ent', JSON.stringify(ent)) } catch (e) {} }
  function apply(ci) {
    var a = (ci && ci.entitlements && ci.entitlements.active) || {};
    ent = { premium: !!a[CFG.entPremium], paliers: !!(a[CFG.entPaliers] || a[CFG.entPremium]) };
    mgmt = (ci && ci.managementURL) || null;
    keep(); emit();
  }
  // Dernier état connu, pour démarrer hors ligne (l'app native le revérifie à chaque lancement).
  if (native || demo) { try { var c = JSON.parse(localStorage.getItem(demo ? 'ascensio-demo-ent' : 'ascensio-ent') || 'null'); if (c) ent = c } catch (e) {} }

  async function init() {
    if (!native) { ready = true; emit(); return }
    try {
      await P.configure({ apiKey: plat === 'ios' ? CFG.iosKey : CFG.androidKey });
      P.addCustomerInfoUpdateListener(apply);
      var r = await P.getCustomerInfo(); apply(r.customerInfo);
      var o = await P.getOfferings(), cur = o && o.current;
      ((cur && cur.availablePackages) || []).forEach(function (p) {
        var t = p.packageType;
        pk[t === 'MONTHLY' ? 'monthly' : t === 'ANNUAL' ? 'annual' : t === 'LIFETIME' ? 'paliers' : p.identifier] = p;
      });
    } catch (e) { console.warn('Store', e) }
    ready = true; emit();
  }
  function price(k) { return pk[k] ? pk[k].product.priceString : CFG.fallback[k] }
  function cancelled(e) { return !!(e && (e.userCancelled || e.code === '1' || e.code === 1 || /cancel/i.test(e.message || ''))) }
  async function buy(k) {
    if (demo) { ent = k === 'paliers' ? { paliers: true, premium: ent.premium } : { paliers: true, premium: true }; keep(); emit(); return true }
    if (!native) throw new Error('web');
    var p = pk[k]; if (!p) throw new Error('offre');
    try { var r = await P.purchasePackage({ aPackage: p }); apply(r.customerInfo); return true }
    catch (e) { if (cancelled(e)) return false; throw e }
  }
  async function restore() {
    if (demo) return ent.paliers || ent.premium;
    if (!native) throw new Error('web');
    var r = await P.restorePurchases(); apply(r.customerInfo); return ent.paliers || ent.premium;
  }
  function manageURL() {
    return mgmt || (plat === 'android' ? 'https://play.google.com/store/account/subscriptions' : 'https://apps.apple.com/account/subscriptions');
  }

  // Scanner de code-barres natif (ML Kit)
  async function scan() {
    var B = C.Plugins.BarcodeScanner;
    if (plat === 'android') {
      var a = await B.isGoogleBarcodeScannerModuleAvailable();
      if (!a.available) { await B.installGoogleBarcodeScannerModule(); throw new Error('module') }
    } else {
      var perm = await B.requestPermissions();
      if (perm.camera !== 'granted' && perm.camera !== 'limited') throw new Error('perm');
    }
    var r = await B.scan({ formats: ['EAN_13', 'EAN_8', 'UPC_A', 'UPC_E'] });
    return r.barcodes && r.barcodes[0] ? r.barcodes[0].rawValue : '';
  }
  // Enregistrer / partager une vidéo (time-lapse Progrès)
  async function saveVideo(blob, name) {
    var b64 = await new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(String(fr.result).split(',')[1]) }; fr.onerror = rej; fr.readAsDataURL(blob) });
    var w = await C.Plugins.Filesystem.writeFile({ path: name, data: b64, directory: 'CACHE' });
    await C.Plugins.Share.share({ title: 'Mon Progrès', files: [w.uri] });
  }
  function buzz() {
    try { if (native) C.Plugins.Haptics.vibrate({ duration: 400 }); else if (navigator.vibrate) navigator.vibrate([300, 100, 300]) } catch (e) {}
  }

  return {
    CFG: CFG, native: native, demo: demo, platform: plat,
    get ent() { return ent }, get ready() { return ready },
    on: function (f) { subs.push(f) }, init: init, price: price, buy: buy, restore: restore, manageURL: manageURL,
    scan: scan, saveVideo: saveVideo, buzz: buzz
  };
})();
