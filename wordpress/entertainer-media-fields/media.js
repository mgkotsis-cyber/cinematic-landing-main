jQuery(document).ready(function($) {

    // Image media picker
    $('.ent-upload').click(function(e) {
        e.preventDefault();

        var target = $(this).data('target');
        var frame = wp.media({
            title: 'Select or Upload Image',
            button: { text: 'Use this image' },
            multiple: false,
            library: { type: 'image' }
        });

        frame.on('select', function() {
            var attachment = frame.state().get('selection').first().toJSON();
            $('#' + target).val(attachment.url);
            $('#preview-' + target).attr('src', attachment.url).show();
        });

        frame.open();
    });

    // Video media picker (NEW)
    $('.ent-upload-video').click(function(e) {
        e.preventDefault();

        var target = $(this).data('target');
        var frame = wp.media({
            title: 'Select or Upload Video',
            button: { text: 'Use this video' },
            multiple: false,
            library: { type: 'video' }
        });

        frame.on('select', function() {
            var attachment = frame.state().get('selection').first().toJSON();
            $('#' + target).val(attachment.url);
        });

        frame.open();
    });

    // Live preview on manual URL input (images)
    $('#thumbnailImage, #sponsorImage, #eventHeroImageDesktop, #eventHeroImageMobile, #eventThumbnailImage').on('input', function() {
        var val = $(this).val().trim();
        var $preview = $('#preview-' + this.id);
        if (val) {
            $preview.attr('src', val).show();
        } else {
            $preview.hide();
        }
    });

    // Ticket warning
    function checkTicketWarning() {
        var active = $('#ticketActive').is(':checked');
        var hasUrl = $('#ticketUrl').val().trim() !== '';
        $('#ent-ticket-warning').toggle(active && !hasUrl);
    }

    $('#ticketActive').on('change', checkTicketWarning);
    $('#ticketUrl').on('input', checkTicketWarning);

});
