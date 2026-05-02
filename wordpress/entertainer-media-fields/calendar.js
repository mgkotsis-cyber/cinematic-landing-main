jQuery(document).ready(function($) {

    var MONTHS = [
        'Ιανουάριος','Φεβρουάριος','Μάρτιος','Απρίλιος','Μάιος','Ιούνιος',
        'Ιούλιος','Αύγουστος','Σεπτέμβριος','Οκτώβριος','Νοέμβριος','Δεκέμβριος'
    ];

    var DAYS = ['Κυ','Δε','Τρ','Τε','Πε','Πα','Σα'];

    function pad(n) { return n < 10 ? '0' + n : '' + n; }

    function todayStr() {
        var now = new Date();
        return now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
    }

    function EntCalendar(wrapId, inputId) {
        this.$wrap  = $('#' + wrapId);
        this.$input = $('#' + inputId);

        var raw = this.$input.val();
        this.selected = raw ? raw.split(',').filter(Boolean) : [];

        var now = new Date();
        this.year  = now.getFullYear();
        this.month = now.getMonth();

        this._render();
        this._bind();
    }

    EntCalendar.prototype._ds = function(y, m, d) {
        return y + '-' + pad(m + 1) + '-' + pad(d);
    };

    EntCalendar.prototype._getRange = function() {
        return {
            start: $('input[name="eventStartDate"]').val() || '',
            end:   $('input[name="eventEndDate"]').val()   || ''
        };
    };

    EntCalendar.prototype._render = function() {
        var y = this.year, m = this.month;
        var firstDay    = new Date(y, m, 1).getDay();
        var daysInMonth = new Date(y, m + 1, 0).getDate();
        var sel         = this.selected;
        var today       = todayStr();
        var range       = this._getRange();
        var hasRange    = range.start && range.end;

        var html = '<div class="ent-cal-header">'
            + '<button type="button" class="ent-cal-nav" data-dir="-1">&#8249;</button>'
            + '<div style="text-align:center;line-height:1.5">'
            + '<div style="font-weight:600">' + MONTHS[m] + '</div>'
            + '<div class="ent-cal-year">'
            + '<button type="button" class="ent-cal-nav-year" data-dir="-1">&#8249;</button>'
            + '<span style="font-size:13px;min-width:36px;text-align:center">' + y + '</span>'
            + '<button type="button" class="ent-cal-nav-year" data-dir="1">&#8250;</button>'
            + '</div>'
            + '</div>'
            + '<button type="button" class="ent-cal-nav" data-dir="1">&#8250;</button>'
            + '</div>'
            + '<div class="ent-cal-grid">';

        DAYS.forEach(function(d) {
            html += '<div class="ent-cal-dayname">' + d + '</div>';
        });

        for (var e = 0; e < firstDay; e++) {
            html += '<div></div>';
        }

        for (var day = 1; day <= daysInMonth; day++) {
            var ds         = this._ds(y, m, day);
            var isSel      = sel.indexOf(ds) !== -1;
            var isToday    = ds === today;
            var isDisabled = hasRange && (ds < range.start || ds > range.end);

            var classes = 'ent-cal-day';
            if (isSel)      classes += ' ent-sel';
            if (isToday)    classes += ' ent-today';
            if (isDisabled) classes += ' ent-disabled';

            html += '<div class="' + classes + '" data-date="' + ds + '" data-disabled="' + (isDisabled ? 1 : 0) + '">' + day + '</div>';
        }

        html += '</div>';

        if (sel.length) {
            html += '<div class="ent-cal-tags">';
            sel.slice().sort().forEach(function(d) {
                html += '<span class="ent-tag" data-date="' + d + '">' + d + ' &times;</span>';
            });
            html += '</div>'
                + '<button type="button" class="ent-cal-clear">Καθαρισμός</button>';
        }

        this.$wrap.html(html);
    };

    EntCalendar.prototype._bind = function() {
        var self = this;

        this.$wrap.on('click', '.ent-cal-nav', function() {
            self.month += parseInt($(this).data('dir'));
            if (self.month > 11) { self.month = 0;  self.year++; }
            if (self.month < 0)  { self.month = 11; self.year--; }
            self._render();
        });

        this.$wrap.on('click', '.ent-cal-nav-year', function() {
            self.year += parseInt($(this).data('dir'));
            self._render();
        });

        this.$wrap.on('click', '.ent-cal-day', function() {
            if ($(this).data('disabled') == 1) return;
            var d = $(this).data('date');
            var i = self.selected.indexOf(d);
            if (i === -1) self.selected.push(d);
            else          self.selected.splice(i, 1);
            self._render();
            self._sync();
        });

        this.$wrap.on('click', '.ent-tag', function() {
            var d = $(this).data('date');
            var i = self.selected.indexOf(d);
            if (i !== -1) self.selected.splice(i, 1);
            self._render();
            self._sync();
        });

        this.$wrap.on('click', '.ent-cal-clear', function() {
            self.selected = [];
            self._render();
            self._sync();
        });

        $('input[name="eventStartDate"], input[name="eventEndDate"]').on('change', function() {
            self._render();
        });
    };

    EntCalendar.prototype._sync = function() {
        this.$input.val(this.selected.join(','));
    };

    if ($('#ent-calendar-wrap').length) {
        new EntCalendar('ent-calendar-wrap', 'eventAvailableDates');
    }

});
