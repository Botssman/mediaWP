<?php
/**
 * Plugin Name: Media library
 * Description: Кастомная медиатека с папками и модалкой.
 * Version: 0.1.0
 * Author: On target
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

define( 'MEDIA_ON_TARGET_PATH', plugin_dir_path( __FILE__ ) );
define( 'MEDIA_ON_TARGET_URL', plugin_dir_url( __FILE__ ) );

// 1) REST API namespace: media-on-target/v1
add_action( 'rest_api_init', function () {
    $namespace = 'media-on-target/v1';

    // --------- GET /items ---------
    register_rest_route( $namespace, '/items', [
        'methods'             => 'GET',
        'permission_callback' => function () {
            return current_user_can( 'upload_files' );
        },
        'callback'            => function ( WP_REST_Request $request ) {
            global $wpdb;

            $table_name = $wpdb->prefix . 'media_on_target_folders';

            $rows = $wpdb->get_results(
                "SELECT id, name, parent_id, created_at FROM $table_name ORDER BY name ASC",
                ARRAY_A
            );

            $folders = [];

            foreach ( $rows as $row ) {
                $folders[] = [
                    'id'       => (int) $row['id'],
                    'name'     => $row['name'],
                    'parentId' => $row['parent_id'] !== null ? (int) $row['parent_id'] : null,
                    'date'     => strtotime( $row['created_at'] ),
                ];
            }

            $attachments = get_posts( [
                'post_type'      => 'attachment',
                'post_status'    => 'inherit',
                'posts_per_page' => 20,
                'orderby'        => 'date',
                'order'          => 'DESC',
            ] );

            $files = [];

            foreach ( $attachments as $att ) {
                $url  = wp_get_attachment_url( $att->ID );
                $mime = get_post_mime_type( $att->ID );
                $type = 'other';

                if ( strpos( $mime, 'image/' ) === 0 ) {
                    $type = 'image';
                } elseif ( strpos( $mime, 'video/' ) === 0 ) {
                    $type = 'video';
                } elseif ( strpos( $mime, 'audio/' ) === 0 ) {
                    $type = 'audio';
                } elseif ( in_array( $mime, [
                    'application/pdf',
                    'application/msword',
                    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                ], true ) ) {
                    $type = 'pdf';
                }

                $folder_id_meta = get_post_meta( $att->ID, '_mot_folder_id', true );
                $folder_id      = $folder_id_meta !== '' ? (int) $folder_id_meta : null;

                $files[] = [
                    'id'       => $att->ID,
                    'name'     => get_the_title( $att->ID ),
                    'url'      => $url,
                    'type'     => $type,
                    'size'     => (int) get_post_meta( $att->ID, '_filesize', true ),
                    'folderId' => $folder_id,
                    'date'     => strtotime( $att->post_date_gmt ),
                ];
            }

            return [
                'ok'            => true,
                'folders'       => $folders,
                'files'         => $files,
                'folderId'      => null,
                'currentFolder' => null,
                'page'          => 1,
                'perPage'       => 12,
                'total'         => count( $folders ) + count( $files ),
            ];
        },
    ] );

    // --------- POST /folders/{id}/rename ---------
    register_rest_route( $namespace, '/folders/(?P<id>\\d+)/rename', [
        'methods'             => 'POST',
        'permission_callback' => function () {
            return current_user_can( 'upload_files' );
        },
        'callback'            => function ( WP_REST_Request $request ) {
            global $wpdb;

            $folder_id = (int) $request->get_param( 'id' );
            $new_name  = trim( (string) $request->get_param( 'name' ) );

            if ( $folder_id <= 0 ) {
                return new WP_REST_Response(
                    [ 'ok' => false, 'error' => 'Неверный ID папки' ],
                    400
                );
            }

            if ( $new_name === '' ) {
                return new WP_REST_Response(
                    [ 'ok' => false, 'error' => 'Имя папки не может быть пустым' ],
                    400
                );
            }

            $table_name = $wpdb->prefix . 'media_on_target_folders';

            $updated = $wpdb->update(
                $table_name,
                [ 'name' => $new_name ],
                [ 'id'   => $folder_id ],
                [ '%s' ],
                [ '%d' ]
            );

            if ( $updated === false ) {
                return new WP_REST_Response(
                    [ 'ok' => false, 'error' => 'Не удалось переименовать папку' ],
                    500
                );
            }

            return [
                'ok'       => true,
                'folderId' => $folder_id,
                'name'     => $new_name,
            ];
        },
    ] );

    // --------- DELETE /folders/{id} ---------
    register_rest_route( $namespace, '/folders/(?P<id>\\d+)', [
        'methods'             => 'DELETE',
        'permission_callback' => function () {
            return current_user_can( 'upload_files' );
        },
        'callback'            => function ( WP_REST_Request $request ) {
            global $wpdb;

            $folder_id = (int) $request->get_param( 'id' );
            if ( $folder_id <= 0 ) {
                return new WP_REST_Response(
                    [ 'ok' => false, 'error' => 'Неверный ID папки' ],
                    400
                );
            }

            $table_name = $wpdb->prefix . 'media_on_target_folders';

            $child_count = (int) $wpdb->get_var(
                $wpdb->prepare(
                    "SELECT COUNT(*) FROM $table_name WHERE parent_id = %d",
                    $folder_id
                )
            );
            if ( $child_count > 0 ) {
                return new WP_REST_Response(
                    [ 'ok' => false, 'error' => 'Нельзя удалить непустую папку (есть вложенные папки)' ],
                    400
                );
            }

            $attachments_in_folder = get_posts( [
                'post_type'      => 'attachment',
                'post_status'    => 'inherit',
                'posts_per_page' => 1,
                'meta_query'     => [
                    [
                        'key'     => '_mot_folder_id',
                        'value'   => $folder_id,
                        'compare' => '=',
                    ],
                ],
                'fields' => 'ids',
            ] );

            if ( ! empty( $attachments_in_folder ) ) {
                return new WP_REST_Response(
                    [ 'ok' => false, 'error' => 'Нельзя удалить непустую папку (есть файлы)' ],
                    400
                );
            }

            $deleted = $wpdb->delete(
                $table_name,
                [ 'id' => $folder_id ],
                [ '%d' ]
            );

            if ( $deleted === false ) {
                return new WP_REST_Response(
                    [ 'ok' => false, 'error' => 'Не удалось удалить папку' ],
                    500
                );
            }

            return [
                'ok'       => true,
                'folderId' => $folder_id,
            ];
        },
    ] );

    // --------- POST /folders ---------
    register_rest_route( $namespace, '/folders', [
        'methods'             => 'POST',
        'permission_callback' => function () {
            return current_user_can( 'upload_files' );
        },
        'callback'            => function ( WP_REST_Request $request ) {
            global $wpdb;

            $table_name = $wpdb->prefix . 'media_on_target_folders';

            $name      = trim( (string) $request->get_param( 'name' ) );
            $parent_id = $request->get_param( 'parentId' );

            if ( $name === '' ) {
                return new WP_REST_Response(
                    [ 'ok' => false, 'error' => 'Имя папки не может быть пустым' ],
                    400
                );
            }

            $parent_id_db = null;
            if ( $parent_id !== null && $parent_id !== '' ) {
                $parent_id_db = (int) $parent_id;
            }

            $inserted = $wpdb->insert(
                $table_name,
                [
                    'name'       => $name,
                    'parent_id'  => $parent_id_db,
                    'created_at' => current_time( 'mysql' ),
                ],
                [ '%s', '%d', '%s' ]
            );

            if ( ! $inserted ) {
                return new WP_REST_Response(
                    [ 'ok' => false, 'error' => 'Не удалось создать папку' ],
                    500
                );
            }

            $id = (int) $wpdb->insert_id;

            return [
                'ok'    => true,
                'folder'=> [
                    'id'       => $id,
                    'name'     => $name,
                    'parentId' => $parent_id_db,
                    'date'     => time(),
                ],
            ];
        },
    ] );

    // --------- POST /items/{id}/move ---------
    register_rest_route( $namespace, '/items/(?P<id>\\d+)/move', [
        'methods'             => 'POST',
        'permission_callback' => function () {
            return current_user_can( 'upload_files' );
        },
        'callback'            => function ( WP_REST_Request $request ) {
            $attachment_id = (int) $request->get_param( 'id' );
            $folder_id     = $request->get_param( 'folderId' );

            if ( $attachment_id <= 0 ) {
                return new WP_REST_Response(
                    [ 'ok' => false, 'error' => 'Неверный ID файла' ],
                    400
                );
            }

            $folder_id_meta = null;
            if ( $folder_id !== null && $folder_id !== '' ) {
                $folder_id_meta = (int) $folder_id;
            }

            if ( $folder_id_meta ) {
                global $wpdb;
                $table_name = $wpdb->prefix . 'media_on_target_folders';
                $exists     = (int) $wpdb->get_var(
                    $wpdb->prepare(
                        "SELECT COUNT(*) FROM $table_name WHERE id = %d",
                        $folder_id_meta
                    )
                );
                if ( ! $exists ) {
                    return new WP_REST_Response(
                        [ 'ok' => false, 'error' => 'Папка не найдена' ],
                        404
                    );
                }
            }

            if ( $folder_id_meta === null ) {
                delete_post_meta( $attachment_id, '_mot_folder_id' );
            } else {
                update_post_meta( $attachment_id, '_mot_folder_id', $folder_id_meta );
            }

            return [
                'ok'       => true,
                'fileId'   => $attachment_id,
                'folderId' => $folder_id_meta,
            ];
        },
    ] );

    // --------- POST /items/{id}/rename ---------
    register_rest_route( $namespace, '/items/(?P<id>\\d+)/rename', [
        'methods'             => 'POST',
        'permission_callback' => function () {
            return current_user_can( 'upload_files' );
        },
        'callback'            => function ( WP_REST_Request $request ) {
            $attachment_id = (int) $request->get_param( 'id' );
            $new_name      = trim( (string) $request->get_param( 'name' ) );

            if ( $attachment_id <= 0 ) {
                return new WP_REST_Response(
                    [ 'ok' => false, 'error' => 'Неверный ID файла' ],
                    400
                );
            }

            if ( $new_name === '' ) {
                return new WP_REST_Response(
                    [ 'ok' => false, 'error' => 'Имя файла не может быть пустым' ],
                    400
                );
            }

            $post = get_post( $attachment_id );
            if ( ! $post || $post->post_type !== 'attachment' ) {
                return new WP_REST_Response(
                    [ 'ok' => false, 'error' => 'Файл не найден' ],
                    404
                );
            }

            $updated_post = [
                'ID'         => $attachment_id,
                'post_title' => $new_name,
            ];

            $res = wp_update_post( $updated_post, true );

            if ( is_wp_error( $res ) ) {
                return new WP_REST_Response(
                    [ 'ok' => false, 'error' => 'Не удалось переименовать файл' ],
                    500
                );
            }

            return [
                'ok'   => true,
                'id'   => $attachment_id,
                'name' => $new_name,
            ];
        },
    ] );

    // --------- DELETE /items/{id} ---------
    register_rest_route( $namespace, '/items/(?P<id>\\d+)', [
        'methods'             => 'DELETE',
        'permission_callback' => function () {
            return current_user_can( 'upload_files' );
        },
        'callback'            => function ( WP_REST_Request $request ) {
            $attachment_id = (int) $request->get_param( 'id' );

            if ( $attachment_id <= 0 ) {
                return new WP_REST_Response(
                    [ 'ok' => false, 'error' => 'Неверный ID файла' ],
                    400
                );
            }

            $post = get_post( $attachment_id );
            if ( ! $post || $post->post_type !== 'attachment' ) {
                return new WP_REST_Response(
                    [ 'ok' => false, 'error' => 'Файл не найден' ],
                    404
                );
            }

            $deleted = wp_delete_attachment( $attachment_id, true );

            if ( ! $deleted ) {
                return new WP_REST_Response(
                    [ 'ok' => false, 'error' => 'Не удалось удалить файл' ],
                    500
                );
            }

            return [
                'ok' => true,
                'id' => $attachment_id,
            ];
        },
    ] );
} );

// 2) Страница в админке "Media library"
add_action( 'admin_menu', function () {
    $hook = add_menu_page(
        'Media library',
        'Media library',
        'upload_files',
        'media-on-target',
        'media_on_target_render_page',
        'dashicons-images-alt2',
        25
    );

    add_action( "admin_print_scripts-$hook", function () {
        wp_dequeue_script( 'svg-painter' );
        wp_deregister_script( 'svg-painter' );

        wp_dequeue_script( 'media-editor' );
        wp_deregister_script( 'media-editor' );

        wp_dequeue_script( 'heartbeat' );
        wp_deregister_script( 'heartbeat' );
    } );
} );

// 2.1) Рендер страницы с учётом режима picker
function media_on_target_render_page() {
    $mode     = isset( $_GET['mot_mode'] ) ? sanitize_text_field( $_GET['mot_mode'] ) : '';
    // по умолчанию 0; если в URL &mot_multiple=1 — будет 1
    $multiple = ( isset( $_GET['mot_multiple'] ) && $_GET['mot_multiple'] === '1' ) ? '1' : '0';

    if ( $mode === 'picker' ) {
        echo '<div id="media-on-target-root" data-mot-mode="picker" data-mot-multiple="' . esc_attr( $multiple ) . '"></div>';
        return;
    }

    echo '<div class="wrap">';
    echo '<h1>Media library</h1>';
    echo '<div id="media-on-target-root" data-mot-mode="" data-mot-multiple="0"></div>';
    echo '</div>';
}

// 2.2) В режиме picker скрываем админ-бар/меню/футер
add_action( 'admin_head', function () {
    $screen = get_current_screen();
    if ( ! $screen || $screen->id !== 'toplevel_page_media-on-target' ) {
        return;
    }

    $mode = isset( $_GET['mot_mode'] ) ? sanitize_text_field( $_GET['mot_mode'] ) : '';
    if ( $mode !== 'picker' ) {
        return;
    }
    ?>
    <style>
        #wpadminbar { display: none !important; }
        html.wp-toolbar { padding-top: 0 !important; }
        #adminmenumain, #adminmenuwrap, #adminmenu, #wpfooter { display: none !important; }
        #wpcontent, #wpbody, #wpbody-content {
            margin: 0 !important;
            padding: 0 !important;
        }
        #media-on-target-root {
            min-height: 100vh;
        }
    </style>
    <?php
} );

// 3) Подключаем React-бандл только на нашей странице
add_action( 'admin_enqueue_scripts', function ( $hook ) {
    if ( $hook !== 'toplevel_page_media-on-target' ) {
        return;
    }

    $js_path  = MEDIA_ON_TARGET_URL . 'build/index.js';
    $css_path = MEDIA_ON_TARGET_URL . 'build/index.css';

    if ( file_exists( MEDIA_ON_TARGET_PATH . 'build/index.css' ) ) {
        wp_enqueue_style(
            'media-on-target-css',
            $css_path,
            [],
            '0.1.0'
        );
    }

    if ( file_exists( MEDIA_ON_TARGET_PATH . 'build/index.js' ) ) {
        wp_register_script(
            'media-on-target-js',
            $js_path,
            [ 'wp-element', 'wp-api-fetch' ],
            '0.1.0',
            true
        );

        wp_localize_script( 'media-on-target-js', 'MediaOnTarget', [
            'restUrl' => esc_url_raw( rest_url( 'media-on-target/v1/' ) ),
            'nonce'   => wp_create_nonce( 'wp_rest' ),
        ] );

        wp_enqueue_script( 'media-on-target-js' );
    } else {
        add_action( 'admin_print_footer_scripts', function () {
            ?>
            <script>
              document.addEventListener('DOMContentLoaded', function () {
                var el = document.getElementById('media-on-target-root');
                if (el) {
                  el.innerHTML = '<p>Здесь будет кастомная медиатека (бандл еще не собран).</p>';
                }
              });
            </script>
            <?php
        } );
    }
} );

// 3.1) В попапе пикера вырубаем media-editor и media-views
add_action( 'admin_enqueue_scripts', function ( $hook ) {
    if ( $hook === 'toplevel_page_media-on-target'
         && isset( $_GET['mot_mode'] )
         && $_GET['mot_mode'] === 'picker'
    ) {
        wp_dequeue_script( 'media-editor' );
        wp_deregister_script( 'media-editor' );

        wp_dequeue_script( 'media-views' );
        wp_deregister_script( 'media-views' );
    }
}, 20, 1 );

// 4) Создание таблицы папок при активации
register_activation_hook( __FILE__, 'media_on_target_activate' );

function media_on_target_activate() {
    global $wpdb;

    $table_name      = $wpdb->prefix . 'media_on_target_folders';
    $charset_collate = $wpdb->get_charset_collate();

    $sql = "CREATE TABLE IF NOT EXISTS $table_name (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        name VARCHAR(191) NOT NULL,
        parent_id BIGINT UNSIGNED NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY  (id),
        KEY parent_id (parent_id)
    ) $charset_collate;";

    require_once ABSPATH . 'wp-admin/includes/upgrade.php';
    dbDelta( $sql );
}

// 5) Скрипт-перехватчик для ACF/медиаполей: открывает нашу библиотеку
add_action( 'admin_enqueue_scripts', function () {
    wp_enqueue_script(
        'media-on-target-picker',
        MEDIA_ON_TARGET_URL . 'picker.js',
        [ 'jquery' ],
        '0.1.0',
        true
    );

    // добавляем mot_multiple=1 для поддержки множественного выбора
    $picker_url = add_query_arg(
        [
            'page'         => 'media-on-target',
            'mot_mode'     => 'picker',
            'mot_multiple' => '1',
        ],
        admin_url( 'admin.php' )
    );

    wp_localize_script( 'media-on-target-picker', 'MediaOnTargetPicker', [
        'pickerUrl' => esc_url_raw( $picker_url ),
    ] );
} );

// 6) Конвертация в WebP через wp_handle_upload (без падения при ошибке)
add_filter( 'wp_handle_upload', function ( $upload, $context ) {
    if ( $context !== 'upload' ) {
        return $upload;
    }

    if ( empty( $_GET['mot_convert_webp'] ) ) {
        return $upload;
    }

    $type      = isset( $upload['type'] ) ? $upload['type'] : '';
    $file_path = isset( $upload['file'] ) ? $upload['file'] : '';

    if ( ! in_array( $type, [ 'image/jpeg', 'image/png' ], true ) ) {
        return $upload;
    }

    if ( ! $file_path || ! file_exists( $file_path ) ) {
        return $upload;
    }

    try {
        $editor = wp_get_image_editor( $file_path );
        if ( is_wp_error( $editor ) ) {
            if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
                error_log( 'MOT WebP editor error: ' . $editor->get_error_message() );
            }
            return $upload;
        }

        $info     = pathinfo( $file_path );
        $new_path = $info['dirname'] . '/' . $info['filename'] . '.webp';

        $saved = $editor->save( $new_path, 'image/webp' );
        if ( is_wp_error( $saved ) || empty( $saved['path'] ) || ! file_exists( $saved['path'] ) ) {
            if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
                error_log( 'MOT WebP save error' );
            }
            return $upload;
        }

        $upload['file'] = $saved['path'];
        $upload['type'] = 'image/webp';

        if ( ! empty( $upload['url'] ) ) {
            $upload['url'] = str_replace(
                basename( $upload['url'] ),
                basename( $saved['path'] ),
                $upload['url']
            );
        }
    } catch ( Throwable $e ) {
        if ( defined( 'WP_DEBUG' ) && WP_DEBUG ) {
            error_log( 'MOT WebP exception: ' . $e->getMessage() );
        }
        return $upload;
    }

    return $upload;
}, 20, 2 );