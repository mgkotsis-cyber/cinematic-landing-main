jQuery(document).ready(function($) {

    var $wrap  = $('#ent-tour-dates-wrap');
    var $input = $('#tourDates');

    if (!$wrap.length || !$input.length) return;

    var dates = [];
    try { dates = JSON.parse($input.val()) || []; } catch(e) { dates = []; }
    if (!Array.isArray(dates)) dates = [];

    function render() {
        var html = '';

        if (dates.length) {
            html += '<div class="ent-td-header"><span>Ημερομηνία</span><span>Τοποθεσία</span><span>Ticket URL</span><span>Label</span><span></span></div>';
        } else {
            html += '<div class="ent-td-empty">Δεν υπάρχουν ημερομηνίες. Πατήστε "Προσθήκη" για να ξεκινήσετε.</div>';
        }

        dates.forEach(function(entry, i) {
            html += '<div class="ent-td-row" data-idx="' + i + '">'
                + '<input type="date" class="ent-td-date" value="' + (entry.date || '') + '">'
                + '<input type="text" class="ent-td-location" value="' + esc(entry.location || '') + '" placeholder="π.χ. Κατράκειο Θέατρο">'
                + '<input type="text" class="ent-td-ticket" value="' + esc(entry.ticketUrl || '') + '" placeholder="https://...">'
                + '<input type="text" class="ent-td-label" value="' + esc(entry.ticketLabel || '') + '" placeholder="Εισιτήρια">'
                + '<button type="button" class="ent-td-remove">✕</button>'
                + '</div>';
        });

        html += '<button type="button" class="ent-td-add">+ Προσθήκη Ημερομηνίας</button>';
        $wrap.html(html);
    }

    function sync() {
        $input.val(JSON.stringify(dates));
    }

    function esc(s) {
        return $('<span>').text(s).html().replace(/"/g, '&quot;');
    }

    // Add
    $wrap.on('click', '.ent-td-add', function() {
        dates.push({ date: '', location: '', ticketUrl: '', ticketLabel: '' });
        render();
        sync();
    });

    // Remove
    $wrap.on('click', '.ent-td-remove', function() {
        var idx = $(this).closest('.ent-td-row').data('idx');
        dates.splice(idx, 1);
        render();
        sync();
    });

    // Update on input
    $wrap.on('input change', '.ent-td-date, .ent-td-location, .ent-td-ticket, .ent-td-label', function() {
        var $row = $(this).closest('.ent-td-row');
        var idx = $row.data('idx');
        dates[idx] = {
            date:        $row.find('.ent-td-date').val(),
            location:    $row.find('.ent-td-location').val(),
            ticketUrl:   $row.find('.ent-td-ticket').val(),
            ticketLabel: $row.find('.ent-td-label').val()
        };
        sync();
    });

    render();
});
