/**
 * Tabs over a venue's Event Spaces Gallery (Resort View / Room View / Activity
 * View).
 *
 * The page has one slick slider and its thumbnail strip, holding every picture.
 * A tab filters both down to its own pictures. The server adds this script to
 * every venue page (worker/site/hotel-inject.ts); a gallery without tabs is
 * treated as one tab holding everything, for the looping strip below.
 *
 * The thumbnail strip has to loop endlessly, and slick will not loop a strip
 * that has no more slides than it shows at once (5, or 3 on phones): it turns
 * looping off and, at the last picture, slides the strip over to blank space.
 * So a tab with that few pictures gets its thumbnails repeated in the strip
 * until there are enough to loop. That breaks slick's own `asNavFor` pairing,
 * which assumes both sliders have the same count, so the two are kept in step
 * here instead: picture N in the main slider goes with every thumbnail whose
 * position is N modulo the tab's picture count.
 *
 * Slick 1.8 may wrap each slide in its own <div>s, so the tab marker is looked
 * for on the slide or on anything inside it.
 */
(function () {
  var TRIES = 100; // ~10s at 100ms: long enough for deferred jQuery and slick.
  var MOST_SHOWN = 5; // The thumbnail strip's widest slidesToShow.

  function ready(callback, triesLeft) {
    var $ = window.jQuery;
    if ($ && $(".main-slider").hasClass("slick-initialized") && $(".thumbnail-slider").hasClass("slick-initialized")) {
      callback($);
    } else if (triesLeft > 0) {
      setTimeout(function () {
        ready(callback, triesLeft - 1);
      }, 100);
    }
  }

  function start($) {
    // No buttons is a gallery without tabs: it still gets the looping strip,
    // as a single tab holding every picture.
    var buttons = document.querySelectorAll("[data-gallery-tab-button]");

    var main = $(".main-slider");
    var thumbs = $(".thumbnail-slider");
    var count = 0; // Pictures in the current tab.

    /** A clean copy of a slide, without slick's state on it. */
    function freshCopy(slide) {
      var copy = $(slide).clone();
      copy
        .removeClass(function (_, names) {
          return (names.match(/\bslick-\S+/g) || []).join(" ");
        })
        .removeAttr("data-slick-index aria-hidden tabindex style id role aria-describedby");
      copy.find("*").removeAttr("tabindex aria-hidden");
      return copy[0].outerHTML;
    }

    // Every thumbnail, clean, and the strip's own settings, taken once: the
    // strip is rebuilt from these on each tab change rather than filtered,
    // because adding the repeats through slick would overwrite the set slick
    // restores when it unfilters, losing the other tabs' pictures.
    var allThumbs = thumbs
      .slick("getSlick")
      .$slides.toArray()
      .map(function (slide) {
        return { html: freshCopy(slide), tab: $(slide).is("[data-gallery-tab]") ? $(slide).attr("data-gallery-tab") : $(slide).find("[data-gallery-tab]").attr("data-gallery-tab") };
      });
    var thumbSettings = $.extend(true, {}, thumbs.slick("getSlick").originalSettings, { asNavFor: null });

    // Unpaired: kept in step by the handlers below.
    main.slick("slickSetOption", "asNavFor", null, false);

    /** Which picture a thumbnail stands for, from its position in the strip. */
    function pictureOf(thumbIndex) {
      var total = thumbs.slick("getSlick").slideCount;
      var index = ((thumbIndex % total) + total) % total;
      return count ? index % count : 0;
    }

    /** Moves the strip to the nearest thumbnail for the given picture. */
    function stripTo(picture) {
      var strip = thumbs.slick("getSlick");
      var total = strip.slideCount;
      var best = picture;
      var bestDistance = Infinity;
      for (var k = picture; k < total; k += count) {
        var distance = Math.abs(k - strip.currentSlide);
        distance = Math.min(distance, total - distance);
        if (distance < bestDistance) {
          best = k;
          bestDistance = distance;
        }
      }
      if (best !== strip.currentSlide) thumbs.slick("slickGoTo", best);
    }

    main.on("beforeChange", function (_event, _slick, _current, next) {
      stripTo(next);
    });

    // A thumbnail (or one of slick's looping copies of one) was clicked.
    thumbs.on("click", ".slick-slide", function () {
      var index = parseInt($(this).attr("data-slick-index"), 10);
      if (!isNaN(index)) main.slick("slickGoTo", pictureOf(index));
    });

    function show(tab) {
      var inTab = function () {
        if (tab === null) return true;
        var slide = $(this);
        var marker = '[data-gallery-tab="' + tab + '"]';
        return slide.is(marker) || slide.find(marker).length > 0;
      };

      main.slick("slickUnfilter");
      main.slick("slickFilter", inTab);
      count = main.slick("getSlick").slideCount;

      // The tab's thumbnails, repeated until the strip has more than it shows
      // at once, so it can loop. One picture has nothing to loop.
      var own = allThumbs
        .filter(function (thumb) {
          return tab === null || thumb.tab === tab;
        })
        .map(function (thumb) {
          return thumb.html;
        });
      var strip = own.slice();
      while (own.length > 1 && strip.length <= MOST_SHOWN) strip = strip.concat(own);

      thumbs.slick("unslick");
      thumbs.html(strip.join(""));
      thumbs.slick(thumbSettings);

      main.slick("slickGoTo", 0, true);

      // Slick's looping copies of the first and last slides carry the same zoom
      // link, so the lightbox would count each picture more than once ("2/11"
      // on a five-picture tab). The copies get a group of their own instead.
      $(".main-slider .slick-cloned [data-fancybox], .main-slider .slick-cloned[data-fancybox]").attr(
        "data-fancybox",
        "gallery-loop-copy",
      );

      buttons.forEach(function (button) {
        var active = button.getAttribute("data-gallery-tab-button") === tab;
        button.classList.toggle("active", active);
        button.setAttribute("aria-selected", active ? "true" : "false");
      });
    }

    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        show(button.getAttribute("data-gallery-tab-button"));
      });
    });

    show(buttons.length ? buttons[0].getAttribute("data-gallery-tab-button") : null);
  }

  function boot() {
    ready(start, TRIES);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
