/* Homepage progressive enhancement: native scrolling, accessible navigation,
   and optional reversible reveals. No GSAP or hidden-content dependency. */
(function () {
  'use strict';
  var doc = document;
  var toggle = doc.getElementById('navToggle');
  var menu = doc.getElementById('navLinks');
  var header = doc.getElementById('mainNav');
  if (!toggle || !menu || !header || !window.matchMedia) return;
  var mobile = window.matchMedia('(max-width: 760px)');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var sections = Array.from(doc.querySelectorAll('main section[id]'));
  var themeSections = sections.filter(function (section, index) {
    return index === 0 || section.dataset.theme !== sections[index - 1].dataset.theme;
  });
  var navLinks = Array.from(menu.querySelectorAll('a[href^="#"]'));
  var parallax = window.ProfileParallax;
  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  var atmosphereLayers = parallax ? [
    { element: doc.querySelector('.profile-atmo-grid-far'), travel: 42, mobileTravel: 24, maxTravel: 110, mobileMaxTravel: 68, direction: -1 },
    { element: doc.querySelector('.profile-atmo-stars-near'), travel: 98, mobileTravel: 54, maxTravel: 220, mobileMaxTravel: 140, direction: 1 }
  ].filter(function (layer) { return layer.element; }) : [];
  var open = false;
  var scheduled = false;
  var depthContext;

  var gsapTriggers = [];
  var gsapReady = false;
  var storyController = null;
  var themeSectionIndex = 0;
  var lastThemeScrollY = window.scrollY;
  doc.documentElement.classList.add('js');

  function setMenu(next, restoreFocus) {
    open = mobile.matches && next;
    var hide = mobile.matches && !open;
    menu.hidden = hide;
    menu.inert = hide;
    menu.setAttribute('aria-hidden', String(hide));
    toggle.setAttribute('aria-expanded', String(open));
    if (restoreFocus) toggle.focus({ preventScroll: true });
  }
  function syncViewport() {
    // Keep focus visible when a desktop link becomes part of a closed mobile menu.
    var focusWasInside = menu.contains(doc.activeElement);
    toggle.hidden = !mobile.matches;
    setMenu(false, mobile.matches && focusWasInside);
    requestUpdate();
  }
  toggle.addEventListener('click', function () { setMenu(!open, false); });
  doc.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && open) { event.preventDefault(); setMenu(false, true); }
  });
  doc.addEventListener('pointerdown', function (event) {
    if (open && !header.contains(event.target)) setMenu(false, false);
  });
  header.addEventListener('focusout', function (event) {
    // WebKit can blur to the body before a pointer click reaches an anchor.
    // Only a known keyboard destination outside the header closes the menu here.
    if (open && event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false, false);
  });

  function destination(hash) {
    if (!hash || hash === '#') return null;
    try { return doc.getElementById(decodeURIComponent(hash.slice(1))); }
    catch (_) { return null; }
  }
  function focusDestination(target, smooth) {
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start', behavior: smooth && !reduced.matches ? 'smooth' : 'instant' });
    requestUpdate();
  }
  doc.addEventListener('click', function (event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var anchor = event.target.closest('a[href^="#"]');
    if (!anchor) return;
    var hash = anchor.getAttribute('href');
    var target = destination(hash);
    if (!target) return;
    event.preventDefault();
    setMenu(false, false);
    if (window.location.hash !== hash) window.history.pushState(null, '', hash);
    if (storyController && storyController.navigate(target.id, {
      focus: !anchor.classList.contains('skip-link'),
      instant: anchor.classList.contains('skip-link')
    })) return;
    focusDestination(target, anchor.classList.contains('skip-link') ? false : true);
  });
  function followHistoryDestination() {
    var target = destination(window.location.hash);
    setMenu(false, false);
    if (!target) return;
    if (storyController && storyController.navigate(target.id, { focus: true, instant: true })) return;
    focusDestination(target, false);
  }
  window.addEventListener('hashchange', followHistoryDestination);
  window.addEventListener('popstate', followHistoryDestination);

  function update() {
    scheduled = false;
    if (storyController && storyController.isActive()) {
      updateParallax();
      return;
    }
    var threshold = header.getBoundingClientRect().height + 32;
    var paperThreshold = threshold + Math.max(180, Math.round(window.innerHeight * .65));
    var paperExitThreshold = threshold + Math.max(120, Math.round(window.innerHeight * .5));
    var themeBuffer = Math.max(48, Math.round(window.innerHeight * .15));
    var active = sections[0];
    sections.forEach(function (section) {
      var sectionThreshold = section.dataset.theme === 'paper' ? paperThreshold : threshold;
      if (section.getBoundingClientRect().top <= sectionThreshold) active = section;
    });
    if (window.scrollY > 0 && window.scrollY + window.innerHeight >= doc.documentElement.scrollHeight - 4) active = sections[sections.length - 1];
    if (!active) return;
    var scrollingDown = window.scrollY >= lastThemeScrollY;
    if (scrollingDown) {
      while (themeSectionIndex < themeSections.length - 1) {
        var nextThemeSection = themeSections[themeSectionIndex + 1];
        var enterThreshold = nextThemeSection.dataset.theme === 'paper' ? paperThreshold : threshold + themeBuffer;
        if (nextThemeSection.getBoundingClientRect().top > enterThreshold) break;
        themeSectionIndex += 1;
      }
    } else {
      while (themeSectionIndex > 0) {
        var currentThemeSection = themeSections[themeSectionIndex];
        var exitThreshold = currentThemeSection.dataset.theme === 'paper' ? paperExitThreshold : threshold;
        if (currentThemeSection.getBoundingClientRect().top <= exitThreshold) break;
        themeSectionIndex -= 1;
      }
    }
    doc.body.dataset.theme = themeSections[themeSectionIndex].dataset.theme || 'paper';
    lastThemeScrollY = window.scrollY;
    navLinks.forEach(function (link) {
      if (link.getAttribute('href') === '#' + active.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    updateParallax();
  }
  function requestUpdate() {
    if (!scheduled) { scheduled = true; window.requestAnimationFrame(update); }
  }
  function preferenceChange() {
    if (!storyController || !storyController.isActive()) {
      if (reduced.matches) clearGsapMotion();
      else initGsapMotion();
    }
    requestUpdate();
  }

  function clearGsapMotion() {
    if (depthContext) { depthContext.revert(); depthContext = null; }
    gsapTriggers.forEach(function (trigger) { trigger.kill(); });

    gsapTriggers = [];

    gsapReady = false;

    doc.querySelectorAll('.profile-atmo-zone-tint').forEach(function (element) { element.style.removeProperty('opacity'); });
  }

  function initZoneTintMotion() {
    var intro = doc.querySelector('.profile-atmo-zone-tint-intro');
    var collection = doc.querySelector('.profile-atmo-zone-tint-collection');
    var contact = doc.querySelector('.profile-atmo-zone-tint-contact');
    var collectionZone = doc.querySelector('.profile-zone-collection');
    var contactZone = doc.querySelector('.profile-zone-contact');
    if (!intro || !collection || !contact || !collectionZone || !contactZone) return;
    gsap.set(intro, { opacity: 1 });
    gsap.set([collection, contact], { opacity: 0 });
    function crossfade(trigger, outgoing, incoming) {
      var tween = ScrollTrigger.create({
        trigger: trigger,
        start: 'top 86%',
        end: 'top 28%',
        scrub: 1.8,
        invalidateOnRefresh: true,
        onUpdate: function (self) {
          gsap.set(outgoing, { opacity: 1 - self.progress });
          gsap.set(incoming, { opacity: self.progress });
        }
      });
      gsapTriggers.push(tween);
    }
    crossfade(collectionZone, intro, collection);
    crossfade(contactZone, collection, contact);
  }

  function initFlowEntrances() {
    // A tall section can span several phone screens. Trigger its parts individually.
    var depthContextCleanups = [];
    var groups = '.section-heading,.tools-heading,.project-card,.about-copy,.capabilities,.team-copy,.team-atlas,.uncharted-row>div,.connect-grid>div';
    doc.querySelectorAll(groups).forEach(function (group) {
      var scene = group.closest('[data-story-scene]').dataset.storyScene;
      var tl = gsap.timeline({ paused: true });
      var side = group.dataset.gsapReveal;
      if (group.matches('.about-copy')) {
        tl.fromTo(group.querySelectorAll('[data-gsap-about]'), { opacity: 0, y: 28 },
          { opacity: 1, y: 0, duration: .82, stagger: .21, ease: 'power2.out' }, 0);
      } else if (!group.matches('.team-atlas,.team-copy,.uncharted-row>div')) {
        var offset = side === 'right' ? 82 : side === 'left' ? -82 : 0;
        tl.fromTo(group, { opacity: 0, x: offset, y: side === 'up' ? 86 : 32 },
          { opacity: 1, x: 0, y: 0, duration: .92, ease: 'power2.out' }, 0);
      }
      window.ProfileDepth.add(tl, scene, group, 0, scene === 'team' ? 1.52 : 1.25);
      // Reset only after the component leaves the viewport, so small reversals
      // near the entry point never interrupt an entrance.
      ScrollTrigger.create({
        trigger: group, start: 'clamp(top 92%)', end: 'bottom top',
        onEnter: function () { tl.play(); },
        onEnterBack: function () { tl.play(); },
        onLeave: function () { if (!group.matches(':focus-within')) tl.pause(0); },
      });
      ScrollTrigger.create({
        trigger: group, start: 'top bottom',
        onLeaveBack: function () { if (!group.matches(':focus-within')) tl.pause(0); }
      });
      var revealFocus = function () { tl.progress(1).pause(); };
      group.addEventListener('focusin', revealFocus);
      depthContextCleanups.push(function () { group.removeEventListener('focusin', revealFocus); });
    });
    return function () {
      depthContextCleanups.forEach(function (remove) { remove(); });
      depthContextCleanups = [];
    };
  }


  function initGsapMotion() {
    if (gsapReady || reduced.matches || !gsap || !ScrollTrigger || (storyController && storyController.isActive())) return;
    gsap.registerPlugin(ScrollTrigger);
    initZoneTintMotion();
    if (window.ProfileDepth) depthContext = gsap.context(initFlowEntrances);
    gsapReady = true;
    window.addEventListener('load', function () { ScrollTrigger.refresh(); }, { once: true });
  }

  function updateParallax() {
    if (!parallax) return;
    var viewportHeight = window.innerHeight;
    atmosphereLayers.forEach(function (layer) {
      var offset = reduced.matches ? 0 : parallax.scrollOffset(window.scrollY, viewportHeight, mobile.matches ? layer.mobileTravel : layer.travel, layer.direction, mobile.matches ? layer.mobileMaxTravel : layer.maxTravel);
      layer.element.style.setProperty('--parallax-y', offset.toFixed(3) + 'px');
    });

  }
  function listen(query, callback) {
    if (query.addEventListener) query.addEventListener('change', callback);
    else query.addListener(callback);
  }

  function syncStoryTone(tone) {
    if (!storyController || !storyController.isActive()) return;
    var previous = doc.body.dataset.theme === 'paper' ? 'paper' : 'night';
    var model = window.ProfileStoryModel;
    doc.body.dataset.theme = model ? model.headerTheme(tone.light, previous) : (tone.light >= .5 ? 'paper' : 'night');
    var sceneTarget = {
      intro: 'library', radio: 'celestial', tools: 'story-tools', workbench: 'about',
      team: 'ai-team', horizon: 'uncharted', contact: 'connect'
    }[tone.scene];
    navLinks.forEach(function (link) {
      if (link.getAttribute('href') === '#' + sceneTarget) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    updateParallax();
  }

  function syncStoryMode(active, state) {
    if (active) {
      clearGsapMotion();
    } else if (state && state.permanentFlow) {
      clearGsapMotion();
    } else {
      initGsapMotion();
      requestUpdate();
    }
  }
  listen(mobile, syncViewport);
  listen(reduced, preferenceChange);
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate, { passive: true });
  window.addEventListener('load', requestUpdate, { once: true });
  doc.addEventListener('toggle', requestUpdate, true);
  if (window.ProfileStory && typeof window.ProfileStory.init === 'function') {
    storyController = window.ProfileStory.init({ onTone: syncStoryTone, onMode: syncStoryMode });
    if (storyController.isActive()) storyController.refresh();
  }
  syncViewport();
  update();

  initGsapMotion();
  var initial = destination(window.location.hash);
  if (initial && !(storyController && storyController.navigate(initial.id, { focus: true, instant: true }))) focusDestination(initial, false);
}());
