<?php
/*
Plugin Name: Entertainer Headless CMS
Description: Media, Event, Tour CPT & Headless endpoints for the Entertainer Next.js platform.
Version: 3.0
Author: Entertainer
*/

if (!defined('ABSPATH')) exit;

/* ==================================================
   0. HEADLESS CONFIG (redirect frontend, CORS, feeds)
   ================================================== */

/* Redirect WP frontend to login (headless mode) */
add_action('template_redirect', function () {
    if (is_admin()) return;
    if (defined('REST_REQUEST') && REST_REQUEST) return;
    if (defined('DOING_AJAX') && DOING_AJAX) return;
    wp_redirect(wp_login_url());
    exit;
});

/* CORS for Next.js frontend */
add_action('rest_api_init', function() {
    remove_filter('rest_pre_serve_request', 'rest_send_cors_headers');
    add_filter('rest_pre_serve_request', function($value) {
        $allowed = ['https://entertainer.gr','https://www.entertainer.gr','http://localhost:3000'];
        $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
        if (in_array($origin, $allowed)) {
            header('Access-Control-Allow-Origin: ' . $origin);
        }
        header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
        header('Access-Control-Allow-Credentials: true');
        header('Access-Control-Allow-Headers: Authorization, Content-Type');
        return $value;
    });
});

/* Disable feeds */
foreach (['do_feed','do_feed_rdf','do_feed_rss','do_feed_rss2','do_feed_atom'] as $feed_hook) {
    add_action($feed_hook, function(){ wp_die('Feed disabled.'); }, 1);
}

/* ==================================================
   1. HEADLESS CONTENT ENDPOINTS
   ================================================== */

const ENTERTAINER_OPTION_KEY = 'entertainer_headless_data';

add_action('rest_api_init', function () {
    register_rest_route('entertainer/v1', '/content', [
        [
            'methods' => 'GET',
            'callback' => function () {
                return rest_ensure_response(get_option(ENTERTAINER_OPTION_KEY, ['contentData'=>[],'popularData'=>[]]));
            },
            'permission_callback' => '__return_true',
        ],
        [
            'methods' => 'POST',
            'callback' => function (WP_REST_Request $request) {
                $payload = $request->get_json_params();
                if (!is_array($payload) || !isset($payload['contentData'])) {
                    return new WP_Error('invalid_payload', 'Invalid payload.', ['status' => 400]);
                }
                update_option(ENTERTAINER_OPTION_KEY, [
                    'contentData' => $payload['contentData'],
                    'popularData' => $payload['popularData'] ?? [],
                ], false);
                return rest_ensure_response(['success' => true, 'message' => 'Saved.']);
            },
            'permission_callback' => function () { return current_user_can('edit_posts'); },
        ],
    ]);
});

/* ==================================================
   2. TOUR CUSTOM POST TYPE
   ================================================== */

function entertainer_register_tour_cpt() {
    register_post_type('tour', [
        'labels' => [
            'name'               => 'Tours',
            'singular_name'      => 'Tour',
            'add_new'            => 'Νέο Tour',
            'add_new_item'       => 'Προσθήκη Tour',
            'edit_item'          => 'Επεξεργασία Tour',
            'view_item'          => 'Προβολή Tour',
            'all_items'          => 'Όλα τα Tours',
            'search_items'       => 'Αναζήτηση Tours',
            'not_found'          => 'Δεν βρέθηκαν tours.',
            'not_found_in_trash' => 'Δεν βρέθηκαν tours στον κάδο.',
            'menu_name'          => '🎤 Tours',
        ],
        'public'       => true,
        'show_ui'      => true,
        'show_in_menu' => true,
        'show_in_rest' => true,
        'menu_icon'    => 'dashicons-tickets-alt',
        'menu_position'=> 5,
        'supports'     => ['title', 'editor', 'thumbnail', 'custom-fields'],
        'has_archive'  => false,
        'rewrite'      => false,
    ]);
}
add_action('init', 'entertainer_register_tour_cpt');

/* ==================================================
   3. REGISTER POST META (for regular posts)
   ================================================== */

function entertainer_register_meta() {

$post_fields = [
    'videoUrl'=>'esc_url_raw','thumbnailImage'=>'esc_url_raw',
    'spotifyEmbedUrl'=>'esc_url_raw','year'=>'sanitize_text_field',
    'sponsorImage'=>'esc_url_raw','sponsorUrl'=>'esc_url_raw',
    'ticketUrl'=>'esc_url_raw','ticketLabel'=>'sanitize_text_field','ticketActive'=>null,
    'eventStartDate'=>'sanitize_text_field','eventEndDate'=>'sanitize_text_field',
    'eventLocation'=>'sanitize_text_field','eventStatus'=>'sanitize_text_field',
    'eventAvailableDates'=>'sanitize_text_field',
    'eventHeroVideoDesktop'=>'esc_url_raw','eventHeroVideoMobile'=>'esc_url_raw',
    'eventHeroImageDesktop'=>'esc_url_raw','eventHeroImageMobile'=>'esc_url_raw',
    'eventThumbnailImage'=>'esc_url_raw',
];

foreach ($post_fields as $key => $sanitize) {
    register_post_meta('post', $key, [
        'type' => $key === 'ticketActive' ? 'boolean' : 'string',
        'single' => true, 'show_in_rest' => true,
        'sanitize_callback' => $sanitize,
        'auth_callback' => '__return_true'
    ]);
}

/* Tour CPT meta */
$tour_fields = [
    'tourHeroVideoDesktop'=>'esc_url_raw','tourHeroVideoMobile'=>'esc_url_raw',
    'tourHeroImageDesktop'=>'esc_url_raw','tourHeroImageMobile'=>'esc_url_raw',
    'tourThumbnailImage'=>'esc_url_raw',
    'tourTicketUrl'=>'esc_url_raw','tourTicketLabel'=>'sanitize_text_field',
    'tourTicketActive'=>null,
    'tourDates'=>null,
    'tourSponsorImage'=>'esc_url_raw','tourSponsorUrl'=>'esc_url_raw',
];

foreach ($tour_fields as $key => $sanitize) {
    register_post_meta('tour', $key, [
        'type' => $key === 'tourTicketActive' ? 'boolean' : 'string',
        'single' => true, 'show_in_rest' => true,
        'sanitize_callback' => $sanitize,
        'auth_callback' => '__return_true'
    ]);
}

}
add_action('init', 'entertainer_register_meta');

/* ==================================================
   4. ENQUEUE ADMIN SCRIPTS
   ================================================== */

function entertainer_enqueue_scripts($hook){
    if(!in_array($hook,['post.php','post-new.php'])) return;
    wp_enqueue_media();
    wp_enqueue_script('entertainer-media',plugin_dir_url(__FILE__).'media.js',['jquery'],'3.0',true);
    wp_enqueue_script('entertainer-calendar',plugin_dir_url(__FILE__).'calendar.js',['jquery'],'3.0',true);
    wp_enqueue_script('entertainer-tour-dates',plugin_dir_url(__FILE__).'tour-dates.js',['jquery'],'3.0',true);
}
add_action('admin_enqueue_scripts','entertainer_enqueue_scripts');

/* ==================================================
   5. META BOXES
   ================================================== */

function entertainer_add_metaboxes(){
    add_meta_box('entertainer_box','Entertainer Settings','entertainer_render_post_box','post','normal','high');
    add_meta_box('entertainer_tour_box','Tour Settings','entertainer_render_tour_box','tour','normal','high');
}
add_action('add_meta_boxes','entertainer_add_metaboxes');

/* ── Post meta box ── */
function entertainer_render_post_box($post){
    wp_nonce_field('entertainer_nonce','entertainer_nonce_field');
    $g = function($k) use ($post){ return get_post_meta($post->ID,$k,true); };
    $statusColors = ['upcoming'=>'#f0a500','active'=>'#46b450','expired'=>'#dc3232','inactive'=>'#999'];
    $eventStatus = $g('eventStatus');
    $statusColor = $statusColors[$eventStatus] ?? '#999';
    ?>
    <h3>Media</h3>
    <?php ent_text('videoUrl',$g('videoUrl'),'Video URL','https://youtube.com/embed/...'); ?>
    <?php ent_image('thumbnailImage',$g('thumbnailImage'),'Thumbnail Image'); ?>
    <?php ent_text('spotifyEmbedUrl',$g('spotifyEmbedUrl'),'Spotify URL','https://open.spotify.com/embed/...'); ?>
    <?php ent_text('year',$g('year'),'Year',date('Y'),'80px'); ?>
    <hr><h3>Sponsor</h3>
    <?php ent_image('sponsorImage',$g('sponsorImage'),'Sponsor Image'); ?>
    <?php ent_text('sponsorUrl',$g('sponsorUrl'),'Sponsor URL'); ?>
    <hr><h3>Tickets</h3>
    <?php ent_text('ticketUrl',$g('ticketUrl'),'Ticket URL'); ?>
    <?php ent_text('ticketLabel',$g('ticketLabel')?:'Buy Tickets','Ticket Button Label'); ?>
    <p><label><input type="checkbox" name="ticketActive" id="ticketActive" value="1" <?php checked($g('ticketActive'),'1'); ?>> Activate Tickets</label></p>
    <hr><h3>Event</h3>
    <p><label>Event Start</label><br><input type="date" name="eventStartDate" value="<?php echo esc_attr($g('eventStartDate')); ?>"></p>
    <p><label>Event End</label><br><input type="date" name="eventEndDate" value="<?php echo esc_attr($g('eventEndDate')); ?>"></p>
    <?php if($eventStatus): ?><p><label>Status</label><br><span style="display:inline-block;padding:3px 12px;border-radius:12px;font-size:12px;font-weight:600;background:<?php echo esc_attr($statusColor); ?>;color:#fff;"><?php echo esc_html(ucfirst($eventStatus)); ?></span></p><?php endif; ?>
    <?php ent_text('eventLocation',$g('eventLocation'),'Location'); ?>
    <p><label><strong>Available Dates</strong></label><br><small style="color:#666;">Κλικ σε ημερομηνία για επιλογή/αποεπιλογή</small></p>
    <input type="hidden" id="eventAvailableDates" name="eventAvailableDates" value="<?php echo esc_attr($g('eventAvailableDates')); ?>">
    <div id="ent-calendar-wrap"></div>
    <hr><h3>Event Hero Videos</h3>
    <?php ent_video('eventHeroVideoDesktop',$g('eventHeroVideoDesktop'),'Hero Video – Desktop'); ?>
    <?php ent_video('eventHeroVideoMobile',$g('eventHeroVideoMobile'),'Hero Video – Mobile'); ?>
    <hr><h3>Event Hero Images</h3>
    <?php ent_image('eventHeroImageDesktop',$g('eventHeroImageDesktop'),'Hero Image – Desktop'); ?>
    <?php ent_image('eventHeroImageMobile',$g('eventHeroImageMobile'),'Hero Image – Mobile'); ?>
    <hr><h3>Event Thumbnail</h3>
    <?php ent_image('eventThumbnailImage',$g('eventThumbnailImage'),'Event Thumbnail Image'); ?>
    <?php ent_calendar_css(); ?>
    <?php
}

/* ── Tour meta box ── */
function entertainer_render_tour_box($post){
    wp_nonce_field('entertainer_nonce','entertainer_nonce_field');
    $g = function($k) use ($post){ return get_post_meta($post->ID,$k,true); };
    ?>
    <p style="background:#f0f6fc;border:1px solid #c3daf0;padding:10px 14px;border-radius:6px;font-size:13px;">
    <strong>ℹ️ Tour slug:</strong> <code>/tour/<?php echo esc_html($post->post_name ?: '...'); ?></code>
    <br><small>Χρησιμοποιεί αυτόματα το slug του post. Αλλάξτε το από "Edit Slug" πάνω.</small>
    </p>

    <h3>🎬 Hero Videos</h3>
    <?php ent_video('tourHeroVideoDesktop',$g('tourHeroVideoDesktop'),'Hero Video – Desktop (landscape)'); ?>
    <?php ent_video('tourHeroVideoMobile',$g('tourHeroVideoMobile'),'Hero Video – Mobile (portrait)'); ?>

    <hr><h3>🖼 Hero Images <small style="color:#888;">(fallback / poster)</small></h3>
    <?php ent_image('tourHeroImageDesktop',$g('tourHeroImageDesktop'),'Hero Image – Desktop'); ?>
    <?php ent_image('tourHeroImageMobile',$g('tourHeroImageMobile'),'Hero Image – Mobile'); ?>

    <hr><h3>📸 Event Thumbnail <small style="color:#888;">(date card image)</small></h3>
    <?php ent_image('tourThumbnailImage',$g('tourThumbnailImage'),'Thumbnail for date cards'); ?>

    <hr><h3>🎟 Tickets <small style="color:#888;">(global fallback)</small></h3>
    <?php ent_text('tourTicketUrl',$g('tourTicketUrl'),'Ticket URL'); ?>
    <?php ent_text('tourTicketLabel',$g('tourTicketLabel')?:'Εισιτήρια','Ticket Button Label'); ?>
    <p><label><input type="checkbox" name="tourTicketActive" value="1" <?php checked($g('tourTicketActive'),'1'); ?>> Activate Tickets</label></p>

    <hr><h3>🤝 Sponsor</h3>
    <?php ent_image('tourSponsorImage',$g('tourSponsorImage'),'Sponsor Image'); ?>
    <?php ent_text('tourSponsorUrl',$g('tourSponsorUrl'),'Sponsor URL'); ?>

    <hr><h3>📅 Tour Dates</h3>
    <p><small style="color:#666;">Προσθέστε ημερομηνίες εμφανίσεων. Κάθε ημερομηνία μπορεί να έχει δικό της location & ticket link.</small></p>
    <input type="hidden" id="tourDates" name="tourDates" value="<?php echo esc_attr($g('tourDates')); ?>">
    <div id="ent-tour-dates-wrap"></div>

    <?php ent_tour_dates_css(); ?>
    <?php
}

/* ── Helper renderers ── */
function ent_text($name,$val,$label,$ph='',$w='100%'){
    ?><p><label><?php echo $label; ?></label><br>
    <input type="text" name="<?php echo $name; ?>" id="<?php echo $name; ?>" value="<?php echo esc_attr($val); ?>" placeholder="<?php echo esc_attr($ph); ?>" style="width:<?php echo $w; ?>;"></p><?php
}
function ent_image($name,$val,$label){
    ?><p><label><?php echo $label; ?></label><br>
    <div style="display:flex;gap:6px;align-items:center;">
    <input type="text" name="<?php echo $name; ?>" id="<?php echo $name; ?>" value="<?php echo esc_attr($val); ?>" placeholder="https://..." style="flex:1;">
    <button type="button" class="button ent-upload" data-target="<?php echo $name; ?>">Upload</button>
    </div>
    <img src="<?php echo esc_url($val); ?>" id="preview-<?php echo $name; ?>" class="ent-preview" style="max-width:160px;max-height:90px;margin-top:6px;border-radius:4px;display:<?php echo $val?'block':'none'; ?>;"></p><?php
}
function ent_video($name,$val,$label){
    ?><p><label><?php echo $label; ?></label><br>
    <div style="display:flex;gap:6px;align-items:center;">
    <input type="text" name="<?php echo $name; ?>" id="<?php echo $name; ?>" value="<?php echo esc_attr($val); ?>" placeholder="https://cdn.../video.mp4" style="flex:1;">
    <button type="button" class="button ent-upload-video" data-target="<?php echo $name; ?>">Upload</button>
    </div></p><?php
}
function ent_calendar_css(){
    ?><style>
    #ent-calendar-wrap{max-width:310px;margin-top:8px;font-family:sans-serif;font-size:13px}
    .ent-cal-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
    .ent-cal-year{display:flex;align-items:center;gap:4px;justify-content:center;margin-top:2px}
    .ent-cal-nav,.ent-cal-nav-year{background:none;border:1px solid #ccc;cursor:pointer;padding:1px 7px;font-size:14px;border-radius:3px;line-height:1.4}
    .ent-cal-nav:hover,.ent-cal-nav-year:hover{background:#f0f0f0}
    .ent-cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:3px}
    .ent-cal-dayname{text-align:center;font-size:11px;color:#888;padding:4px 0;font-weight:600}
    .ent-cal-day{text-align:center;padding:6px 2px;border-radius:4px;cursor:pointer;border:1px solid transparent}
    .ent-cal-day:hover:not(.ent-disabled){background:#e8f4fd;border-color:#a8d4f0}
    .ent-cal-day.ent-sel{background:#2271b1;color:#fff;border-color:#2271b1;font-weight:600}
    .ent-cal-day.ent-today:not(.ent-sel){border-color:#2271b1;font-weight:700}
    .ent-cal-day.ent-disabled{color:#ccc;cursor:default}
    .ent-cal-tags{margin-top:10px;display:flex;flex-wrap:wrap;gap:6px}
    .ent-tag{background:#e8f4fd;border:1px solid #a8d4f0;border-radius:12px;padding:3px 10px;font-size:12px;cursor:pointer}
    .ent-tag:hover{background:#fde8e8;border-color:#f0a8a8;text-decoration:line-through}
    .ent-cal-clear{margin-top:8px;font-size:12px;color:#dc3232;cursor:pointer;background:none;border:none;padding:0;text-decoration:underline}
    </style><?php
}
function ent_tour_dates_css(){
    ?><style>
    .ent-td-row{display:grid;grid-template-columns:120px 1fr 1fr 120px auto;gap:8px;align-items:center;margin-bottom:8px;padding:8px 10px;background:#f9f9f9;border:1px solid #e0e0e0;border-radius:6px}
    .ent-td-row input{width:100%;padding:4px 6px;border:1px solid #ccc;border-radius:3px}
    .ent-td-remove{background:#dc3232;color:#fff;border:none;border-radius:3px;cursor:pointer;padding:4px 10px;font-size:12px;font-weight:600}
    .ent-td-remove:hover{background:#a82020}
    .ent-td-add{margin-top:8px;cursor:pointer;background:#2271b1;color:#fff;border:none;border-radius:4px;padding:6px 16px;font-size:13px;font-weight:600}
    .ent-td-add:hover{background:#135e96}
    .ent-td-empty{color:#888;font-style:italic;font-size:13px;margin-bottom:8px}
    .ent-td-header{display:grid;grid-template-columns:120px 1fr 1fr 120px auto;gap:8px;font-size:11px;font-weight:600;color:#888;text-transform:uppercase;letter-spacing:.08em;margin-bottom:4px;padding:0 10px}
    @media(max-width:782px){.ent-td-row,.ent-td-header{grid-template-columns:1fr}.ent-td-header{display:none}}
    </style><?php
}

/* ==================================================
   6. SAVE META
   ================================================== */

function entertainer_save_post($post_id){
    if(!isset($_POST['entertainer_nonce_field'])) return;
    if(!wp_verify_nonce($_POST['entertainer_nonce_field'],'entertainer_nonce')) return;
    if(defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) return;
    if(!current_user_can('edit_post',$post_id)) return;

    $type = get_post_type($post_id);

    if($type === 'post'){
        $text = ['videoUrl','thumbnailImage','spotifyEmbedUrl','year','sponsorImage','sponsorUrl',
                 'ticketUrl','ticketLabel','eventStartDate','eventEndDate','eventLocation',
                 'eventHeroVideoDesktop','eventHeroVideoMobile','eventHeroImageDesktop','eventHeroImageMobile','eventThumbnailImage'];
        foreach($text as $f){
            if(!isset($_POST[$f])) continue;
            $v = sanitize_text_field($_POST[$f]);
            if(str_contains($f,'Url')||str_contains($f,'Image')||str_contains($f,'Video')) $v=esc_url_raw($_POST[$f]);
            update_post_meta($post_id,$f,$v);
        }
        update_post_meta($post_id,'ticketActive',isset($_POST['ticketActive'])?'1':'0');

        if(isset($_POST['eventAvailableDates'])){
            $raw=sanitize_text_field($_POST['eventAvailableDates']);
            $dates=array_filter(array_map('trim',explode(',',$raw)),function($d){return(bool)preg_match('/^\d{4}-\d{2}-\d{2}$/',$d);});
            update_post_meta($post_id,'eventAvailableDates',implode(',',$dates));
        }

        /* auto status */
        $start=get_post_meta($post_id,'eventStartDate',true);
        $end=get_post_meta($post_id,'eventEndDate',true);
        $today=wp_date('Y-m-d');
        $status='inactive';
        if($start){if($today<$start)$status='upcoming';elseif($end&&$today>$end)$status='expired';else $status='active';}
        update_post_meta($post_id,'eventStatus',$status);
    }

    if($type === 'tour'){
        $text = ['tourHeroVideoDesktop','tourHeroVideoMobile','tourHeroImageDesktop','tourHeroImageMobile',
                 'tourThumbnailImage','tourTicketUrl','tourTicketLabel','tourSponsorImage','tourSponsorUrl'];
        foreach($text as $f){
            if(!isset($_POST[$f])) continue;
            $v=sanitize_text_field($_POST[$f]);
            if(str_contains($f,'Url')||str_contains($f,'Image')||str_contains($f,'Video')) $v=esc_url_raw($_POST[$f]);
            update_post_meta($post_id,$f,$v);
        }
        update_post_meta($post_id,'tourTicketActive',isset($_POST['tourTicketActive'])?'1':'0');

        if(isset($_POST['tourDates'])){
            $raw=wp_unslash($_POST['tourDates']);
            $decoded=json_decode($raw,true);
            if(is_array($decoded)){
                $clean=[];
                foreach($decoded as $e){
                    if(!is_array($e))continue;
                    $d=sanitize_text_field($e['date']??'');
                    if(!$d)continue;
                    $clean[]=['date'=>$d,'location'=>sanitize_text_field($e['location']??''),
                              'ticketUrl'=>esc_url_raw($e['ticketUrl']??''),'ticketLabel'=>sanitize_text_field($e['ticketLabel']??'')];
                }
                update_post_meta($post_id,'tourDates',wp_json_encode($clean));
            } else {
                update_post_meta($post_id,'tourDates','');
            }
        }
    }
}
add_action('save_post','entertainer_save_post');
