<?php
declare(strict_types=1);

namespace App\Core;

final class Router
{
    private array $routes = [];

    public function get(string $pattern, string|array|\Closure $handler, array $mw = []): void
    {
        $this->add(['GET', 'HEAD'], $pattern, $handler, $mw);
    }

    public function post(string $pattern, string|array|\Closure $handler, array $mw = []): void
    {
        $this->add(['POST'], $pattern, $handler, $mw);
    }

    public function any(string $pattern, string|array|\Closure $handler, array $mw = []): void
    {
        $this->add(['GET', 'HEAD', 'POST'], $pattern, $handler, $mw);
    }

    public function add(array $methods, string $pattern, string|array|\Closure $handler, array $mw = []): void
    {
        $regex = preg_replace_callback('#\{(\w+)(?::((?:[^{}]|\{[^{}]*\})+))?\}#', static function ($m) {
            $re = $m[2] ?? match ($m[1]) {
                'id' => '\d+',
                default => '[^/]+',
            };
            return '(?P<' . $m[1] . '>' . $re . ')';
        }, $pattern);
        $this->routes[] = [$methods, '#^' . $regex . '$#u', $handler, $mw];
    }

    public function dispatch(string $method, string $path): void
    {
        $allowed = false;
        foreach ($this->routes as [$methods, $regex, $handler, $mw]) {
            if (!preg_match($regex, $path, $m)) {
                continue;
            }
            if (!in_array($method, $methods, true)) {
                $allowed = true;
                continue;
            }
            $params = array_filter($m, 'is_string', ARRAY_FILTER_USE_KEY);
            foreach ($mw as $middleware) {
                Middleware::run($middleware);
            }
            $this->call($handler, $params);
            return;
        }
        if ($allowed) {
            http_response_code(405);
            echo __('Method not allowed');
            return;
        }
        abort(404);
    }

    private function call(string|array|\Closure $handler, array $params): void
    {
        if ($handler instanceof \Closure) {
            $handler(...$params);
            return;
        }
        if (is_string($handler)) {
            [$class, $method] = explode('@', $handler);
            $handler = ['App\\Controllers\\' . $class, $method];
        }
        [$class, $method] = $handler;
        $controller = new $class();
        $controller->$method(...array_values($params));
    }
}
